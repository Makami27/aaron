# 07. Interview questions

### Walk me through the project.
Use the 30-second pitch in [00-overview.md](00-overview.md), then trace one checkout from
[05-code-tour.md](05-code-tour.md).

### Why PostgreSQL?
The hard part is several rows changing together under contention. I need real transactions, row locks and
unique rules. Postgres gives me all three, and partial indexes for "one pending order per bag".
*Follow-up: could you use MongoDB?* It has transactions too, but I would lose `FOR UPDATE` and CHECK rules,
which are the simplest tools for this job.

### Why Express and React?
I know them well, and neither is the interesting part. The design doesn't depend on them.

### How does the stock hold work?
A pending order with time left is the hold. Available is stock minus units in those orders. Checkout locks
the product rows, reads available, and inserts the order in the same transaction.
*Follow-up: what cleans up expired holds?* Nothing. They stop counting when the clock passes them.

### What if two users buy the last watch at the same moment?
Both run `SELECT … FOR UPDATE` on the same row. One gets the lock, the other waits. The first inserts its
order and commits. The second continues, now sees 0 available, and gets 409 `SOLD_OUT`. Tested with ten at
once, and with 200 buyers for 10 units.
*Follow-up: does the second see the first's order?* Yes. In READ COMMITTED, each statement sees everything
committed before it started, and the availability query starts after the lock is granted.

### What if Paystack sends the webhook twice?
The second insert into `payment_events` hits the unique rule and does nothing. If both arrive at once, the
second waits for the first to commit. We answer 200 both times, so Paystack stops.

### What if your server crashes in the middle of a webhook?
Everything is one transaction, so nothing is saved, including the event row. Paystack didn't get a 200, so it
sends again. There is a test that forces this.

### Why not trust the redirect?
Anyone can type that address. And a real buyer may close the tab. The order page only reads.

### What if the webhook never arrives?
The order shows as expired and the money sits in Paystack. That is a known gap. I would add a job that asks
Paystack's verify endpoint about recent unpaid orders. See 08-limitations.

### What if someone pays after the hold ends?
If the watch is free, they get it. If not, the order becomes `refund_due`. I never refuse the webhook, because
the money has already moved.

### How do you verify the webhook?
HMAC-SHA512 over the raw bytes, compared in constant time. The raw body matters: parsing and re-encoding JSON
changes the bytes. I support Paystack's newer timestamped header as well.

### What about deadlocks?
Every path locks in the same sequence: event, order, products, and products in id order. Two buyers with the
same watches in a different order have a test. Locking one by one in bag order makes it fail.

### What breaks at 10x traffic?
See [06-scaling-and-failures.md](06-scaling-and-failures.md). First the ten-connection pool, then the queue on
a single hot product row.

### How did you test it?
Against a real PostgreSQL, because locks can't be mocked. Then I removed each safeguard on purpose. Two
removals went unnoticed at first, so I fixed the tests.

### What was hardest?
Finding that my concurrency test passed for the wrong reason. The pool was cold, so ten "simultaneous" buyers
ran one after another on one connection.

### What would you change?
Add the reconciliation job, give each admin their own account, and refund through the API.

### How did you make the 3D hero fast?
Measured first. Then a poster, three.js in its own late file, a still copy of the hero in the HTML, and a rule
that slow connections never download the 3D. The numbers are in 06.

### How can an attacker abuse this?
They can hold stock without paying. Each order may hold two of a watch, checkout is limited per IP address, and
holds end after 15 minutes. A determined attacker with many addresses could still do it. A real shop would
ask for a verified phone or card first.

### Is the client trusted with prices?
No. It sends ids and quantities. The server reads prices, and later compares Paystack's amount with the order.

### How did you use AI to build it?
Answer honestly. An AI assistant (Claude Code) wrote the code and these notes from a brief I gave: the features,
the stack, the rule that only a verified webhook confirms payment, and the naive-then-break-then-fix process.
Then say what **you** did to own it: which parts you rewrote, which tests you broke, what you can change live.
Work through [09-study-guide.md](09-study-guide.md) first, so this answer is true and strong.
