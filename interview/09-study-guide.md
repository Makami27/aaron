# 09. Study guide

One to two hours a day. Don't move on until you can explain the day's part without looking.

**Day 1. Run it and use it.** Follow the README. Buy a watch with two browsers open. Press the "3 times at once"
button. Open the database and look at `orders` and `payment_events`.
*Exercise: before looking at the tables, write down what you expect to find in them.*

**Day 2. The design.** Read 01 and 02. Draw the three sequence diagrams from memory.
*Exercise: explain to someone why there is no `reserved` column.*

**Day 3. Break it.** Read 04. In `server/src/services/checkout.js`, delete the `lockProducts` line and run the
tests. Put it back. In `server/tests/helpers.js`, make `warmUpPool` do nothing and delete the lock again. Watch
the tests pass while the code is wrong.
*Exercise: explain why.*

**Day 4. Rewrite the hold.** Delete the body of `holdStock` and write it again from the steps in 04.
*Exercise: then do `findOrCreateOrder`.*

**Day 5. Rewrite the webhook.** Delete the body of `settleOrder` and write it again. Then swap
`clock_timestamp()` for `now()` in `server/src/db/queries/orders.js` and read the test that fails.
*Exercise: draw the timeline of that test on paper.*

**Day 6. Locks by hand.** Open two `psql` windows. In both: `BEGIN; SELECT * FROM products WHERE id = 1 FOR
UPDATE;`. Watch the second wait. Then make a real deadlock with two products.
*Exercise: find the rule in the code that prevents it.*

**Day 7. Signatures.** Read `server/src/services/paystack.js`. Write a small script that sends your own signed
webhook to the running server. Change one character of the body and watch it get refused.

**Day 8. The admin and security.** Read `adminAuth.js` and `server/src/routes/admin.js`.
*Exercise: add an endpoint that lists only `refund_due` orders, with a test.*

**Day 9. The client and the hero.** Read `client/src/hero/`. Throttle Chrome to Slow 3G and watch the Network tab.
*Exercise: change `GIVE_UP_AFTER_MS` to 100 and explain what you see.*

**Day 10. Close a gap.** Pick one from 08-limitations. The best choice is the reconciliation job: a script that
asks Paystack's verify endpoint about recent unpaid orders and passes the result through `handlePaystackEvent`.
*Exercise: say out loud why it is safe for it to run at the same time as a webhook.*

**Day 11. Talk.** Answer every question in 07 out loud, without notes. Record yourself.

**Study this first if you have one evening:** `server/src/services/payments.js` and 04-hard-problem.md.
