# 00. Overview

## 30-second pitch

> AARON is a full-stack shop for a fictional watch brand: React, Express and PostgreSQL, with Paystack for
> payment. The interesting part is that many watches are the last one. I made sure two buyers can't both get
> it, using row locks and expiring holds, and that a payment webhook that arrives five times counts once. I
> built the naive version first, wrote tests that broke it, then fixed it. The landing page has a rotating 3D
> watch that never slows down a 3G phone, and I measured that too.

## 2-minute walkthrough

1. **Open the landing page.** "The first thing you see is an image that is already in the HTML. The 3D loads
   later, only if the connection and device can take it. Same camera, same lights, so it just starts to turn."
2. **Open two browsers, put Moss agate (one in stock) in both bags.** Check out in the first. Then in the
   second: "sold out, or another buyer is paying for the last one". "That order is pending, and a pending
   order with time left is the hold. There is no reserved counter."
3. **On the fake Paystack page, press "send the webhook 3 times at once".** "Three signed webhooks, one
   event row, one unit taken. The database has a unique rule on the event."
4. **Show `server/src/services/payments.js`.** "Event, order, products, status, amount, stock, commit. One
   transaction. If it dies halfway, nothing happened and Paystack's retry does the work."
5. **Show the table in `04-hard-problem.md`.** "I removed each safeguard to see if a test noticed. One didn't,
   because my connection pool was cold and nothing was racing. That taught me to test my tests."
6. **Open the admin, move the order forward.** "One step at a time, checked in the SQL. Not even the admin can
   mark an order paid."

## What is in the box

| Part | Where |
|------|-------|
| API | `server/src/` |
| Tests | `server/tests/` |
| Client | `client/src/` |
| Local Paystack stand-in, load test | `server/dev/` |
| Image and model generator, hero measurements | `tools/` |
