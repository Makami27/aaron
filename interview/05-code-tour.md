# 05. Code tour

## Reading order

Read in this order. The whole server takes about two hours.

**Start**
1. `server/src/index.js`: starts the server.
2. `server/src/app.js`: middleware and routes, in order. Note the webhook comes before `express.json`.
3. `server/src/config.js`: every environment variable.
4. `server/src/errors.js` and `server/src/middleware/errorHandler.js`: one error shape.
5. `server/src/middleware/validate.js`: input checks.

**Database**

6. `server/src/db/migrations/`, files 001 to 005: the tables, in the order the project grew.
7. `server/src/db/pool.js`: `withTransaction`.
8. `server/src/db/queries/products.js`: find `AVAILABLE` and `lockProducts`.
9. `server/src/db/queries/orders.js`: find `CURRENT_STATUS`.
10. `server/src/db/queries/paymentEvents.js`: the idempotency insert.

**The core**

11. `server/src/services/checkout.js`: hold the stock, start the payment.
12. `server/src/services/paystack.js`: the call and the signature check.
13. `server/src/routes/paystackWebhook.js`: the only door to "paid".
14. `server/src/services/payments.js`: what a payment means.
15. `server/tests/hardProblem.test.js`: the proof.

**The rest of the server**

16. `server/src/services/catalogue.js`, `orders.js`: reading.
17. `server/src/services/adminAuth.js`, `adminProducts.js`, `adminOrders.js`.
18. `server/src/routes/`: thin HTTP.

**Client**

19. `client/index.html`: the still copy of the hero.
20. `client/src/App.jsx`: routes, loaded lazily.
21. `client/src/hero/Hero.jsx` → `Hero3d.jsx` → `shouldLoad3d.js` → `WatchCanvas.jsx` → `studio.js`.
22. `client/src/lib/api.js`, `useApi.js`, `bag.jsx`.
23. `client/src/pages/Checkout.jsx` and `Order.jsx`.

## One request, traced: `POST /api/checkout`

Ada buys the last Moss agate.

1. **Browser.** `handleSubmit` in `client/src/pages/Checkout.jsx` sends the bag's `checkoutKey`, the
   customer and the items. No prices: the server decides those.
2. **`server/src/app.js`.** `express.json` parses the body, then `checkoutRouter`.
3. **`server/src/middleware/rateLimits.js`.** `checkoutLimit` counts the request.
4. **`server/src/routes/checkout.js`.** `parseOrThrow(checkoutSchema, …)` checks the body, then calls
   `checkout(request)`.
5. **`server/src/services/checkout.js` → `checkout`.** Opens a transaction around `findOrCreateOrder`.
6. **`findOrCreateOrder`.** `lockCheckoutKey` makes a double click wait. `findPendingOrderByCheckoutKey`
   looks for this bag's open order. None, so `holdStock`.
7. **`holdStock`.** `lockProducts` (`FOR UPDATE`), then `findProductsByIds` reads `available` = 1,
   `priceItems` checks it, `insertOrder` and `insertOrderItem` write. COMMIT. The watch is now held.
8. **`startPayment`.** Outside the transaction, `initializeTransaction` in
   `server/src/services/paystack.js` calls Paystack. On failure, `expireOrder` gives the watch back and
   the buyer gets `502 PAYMENT_UNAVAILABLE`.
9. **`saveAuthorizationUrl`.** Remembers Paystack's page for this order.
10. **Response.** `201 { reference, authorizationUrl }`. The browser goes to Paystack.

Then, later: `POST /api/webhooks/paystack`

1. `server/src/routes/paystackWebhook.js` keeps the raw bytes and calls `isGenuineWebhook`.
2. `handlePaystackEvent` in `server/src/services/payments.js` opens one transaction.
3. `insertPaymentEvent` returns `false` for a copy, and everything stops there.
4. `settleOrder`: `lockOrderByReference`, `findOrderItems`, `lockProducts`, `findOrderByReference`.
5. `amountProblem` and `hasStockFor` decide. Then `takeStock` and `markOrderPaid`, or `markRefundDue`.
6. COMMIT, then 200. Any error before that rolls back and answers 500, and Paystack tries again.

Meanwhile `client/src/pages/Order.jsx` asks `GET /api/orders/:reference` every three seconds, and shows
"paid" when the server says so.
