# 04. The hard problem

**Never sell a watch twice. Never process a payment twice.**

This file tells the story in the order it happened. Each stage is a commit, so you can check it out.

| Stage | Commit message |
|-------|----------------|
| Naive | `add bag, checkout and order page (naive: no stock hold yet)` and `add paystack webhook with signature check (naive: no idempotency)` |
| Breaks | `test: prove the naive checkout and webhook break (6 failing tests)` |
| Fix 1 | `fix overselling: lock products and let pending orders hold stock with an expiry` |
| Fix 2 | `fix double processing: idempotent webhooks, late payments and amount checks` |

## Stage 1: the naive version

It looks reasonable, and all 20 ordinary tests passed.

```js
// checkout
const products = await findProductsByIds(pool, ids);          // 1. read stock
if (product.stock < quantity) throw soldOut(product.name);    // 2. check
await insertOrder(...);                                       // 3. write

// webhook
const [product] = await findProductsByIds(pool, [productId]); // 1. read stock
await setStock(pool, productId, product.stock - quantity);    // 2. write back
await markOrderPaid(pool, order.id);
```

Three mistakes:

1. **Check, then act.** Between the check and the insert, other buyers pass the same check.
2. **Read, change in JavaScript, write back.** Two sales both read 5 and both write 4. One sale is lost.
3. **Trust in exactly-once delivery.** A webhook sender that gets no answer sends again.

## Stage 2: tests that break it

`server/tests/hardProblem.test.js`, run against the naive version:

| Test | Expected | Naive result |
|------|----------|--------------|
| Ten buyers check out the last watch at once | 1 order | **10 orders** |
| Second buyer arrives while the first is paying | refused | **accepted** |
| Same webhook twice | stock 4 | **3** |
| Same webhook five times at once | stock 4 | **2** |
| Copy arrives after the order shipped | `shipped` | **back to `paid`** |
| Four different orders paid at once, stock 5 | stock 1 | **3** |

### The patch that looks right and isn't

The obvious patch is one line in the webhook: "if the order is not pending, stop". Three runs:

| Test | Run 1 | Run 2 | Run 3 |
|------|-------|-------|-------|
| Same webhook twice, one after another | pass | pass | pass |
| Same webhook five times at once (should leave 4) | **3** | **1** | **3** |

It only works when copies arrive one after another. When they arrive together, they all read `pending`
before any of them writes `paid`. A check in application code is not a lock.

## Stage 3: the fix

### Part 1. The hold

A pending order with time left **is** the hold. Nothing else stores "reserved".

```
available = stock − units in pending orders whose hold_expires_at is in the future
```

`holdStock` in `server/src/services/checkout.js`, inside one transaction:

1. `lockProducts`: `SELECT … FOR UPDATE`, in id order. The second buyer waits here.
2. Read `available`. Because we hold the lock, nobody can change it under us.
3. Insert the order and its items.
4. Commit. The lock goes, the next buyer sees our hold and gets `SOLD_OUT`.

Why id order? If buyer A locks watch 1 then 2, and buyer B locks 2 then 1, each waits for the other
forever. Locking in one fixed order makes that impossible. PostgreSQL would detect it and kill one of
them, so without this rule some buyers see a server error.

Why call Paystack **after** the commit? A slow Paystack would otherwise keep the product locked and
every other buyer of that watch would wait.

### Part 2. Idempotent webhooks

`handlePaystackEvent` in `server/src/services/payments.js`, one transaction:

1. Insert the event. `UNIQUE (event_type, transaction_id)` with `ON CONFLICT DO NOTHING`. If a copy is
   being handled right now, this insert **waits** for it. If it committed, we insert nothing and stop.
2. Lock the order, then the products.
3. Read the order's status **now**, after the locks.
4. Check status, currency and amount.
5. Take the stock and mark the order paid.
6. Commit everything together.

If the server dies before step 6, the event row disappears with the rest, so Paystack's next try does
the work. If the event row were saved on its own first, a crash would leave "already handled" with
nothing handled, and the buyer would pay for nothing.

### Part 3. Money that arrives late

The hold is 15 minutes, but a bank transfer can take longer.

| Situation | Result |
|-----------|--------|
| Hold still live | Paid. One of the units on the shelf is ours. |
| Hold over, watch still free | Paid. Nobody is hurt. |
| Hold over, someone else holds it or bought it | `refund_due`. The other buyer keeps it. |
| Wrong amount or currency | `refund_due`, with the reason saved for the admin. |

Never "reject" the webhook in these cases. The money has moved already. Answer 200 and record the truth.

### The subtlest bug: which clock?

In PostgreSQL, `now()` is the time the **transaction began**, not the time it is. Suppose a webhook
arrives one second before the hold ends and then waits two seconds for a lock. Meanwhile the hold ends,
another buyer takes the watch and commits. With `now()`, the webhook still believes its hold is alive and
sells the watch again. `clock_timestamp()` is the real time. The test
"a hold that runs out while the webhook waits for a lock counts as late" fails with `now()` and passes
with `clock_timestamp()`.

## Stage 4: testing the tests

Each safeguard was removed on purpose, and the whole suite was run. A safeguard that can be removed
without any test failing is not proven.

| Removed | First result | After improving the tests |
|---------|--------------|---------------------------|
| Product row lock in checkout | **nothing failed** | "ten buyers" fails |
| Bag lock (`lockCheckoutKey`) | **nothing failed** | "double click" fails |
| Fixed lock order (lock one by one in bag order) | not tried | "different order" fails |
| `clock_timestamp()` replaced by `now()` | "counts as late" fails | same |
| Late payment may only use free units | 2 tests fail | same |
| Amount and currency check | 2 tests fail | same |
| Event row in the same transaction | "a crash halfway" fails | same |
| Event UNIQUE check only | nothing failed | nothing failed (see below) |
| Status check only | not tried | nothing failed (see below) |
| Event check **and** status check | not tried | 3 tests fail |

**Why did removing the row lock go unnoticed?** The test sent ten checkouts at once, but the connection
pool started empty. Opening a connection takes longer than one checkout, so the single open connection
handled all ten buyers one after another. Nothing raced. The fix is `warmUpPool` in
`server/tests/helpers.js`, which opens all ten connections first.

**Why can either duplicate check be removed alone?** They are two layers. The UNIQUE rule stops copies of
the same event. The status check, done while holding the locks, stops anything from paying an order twice.
Each is enough for the cases tested, and removing both breaks three tests. The UNIQUE rule stays because
it lives in the database, where no later code change can skip it, and because the saved events are the
evidence when a buyer says "I paid".

## Say it in an interview

> The shop can't sell the last watch twice. At checkout I lock the product rows, count unexpired pending
> orders as held, and insert the order in the same transaction. When Paystack confirms, I insert the event
> into a table with a unique rule, in the same transaction that takes the stock, so a repeated webhook does
> nothing and a crash leaves nothing half done. I built the naive version first and wrote tests that broke
> it: it sold one watch ten times. Then I removed each safeguard to check the tests notice, and found my
> concurrency test was passing for the wrong reason, because the connection pool was cold.
