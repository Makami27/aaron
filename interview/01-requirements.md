# 01. Requirements

Written before any code.

## Pitch (one sentence)

AARON is an online shop for a fictional watch brand, where a buyer can reserve a watch, pay with
Paystack, and follow the order to delivery, and where two people can never be sold the same last watch.

## The one hard problem

**Never sell a watch twice, and never process a payment twice.**

Two things make this hard:

1. Two buyers can reach checkout for the last watch in the same millisecond.
2. Paystack can send the same "payment succeeded" webhook more than once, at the same time, or after
   the buyer's reservation has run out.

Everything else in the project is deliberately ordinary.

## Target role

Full-stack / backend engineer.

## MVP (this and nothing else)

| # | Feature |
|---|---------|
| 1 | Landing page with one rotating 3D watch: poster image first, 3D loaded later, poster kept on slow connections |
| 2 | Catalogue and product pages with basic filters |
| 3 | Cart and Paystack checkout, confirmed only by a verified webhook |
| 4 | Stock hold with expiry during checkout |
| 5 | Orders: pending → paid → packed → shipped → delivered |
| 6 | Small admin: products, stock, order status |

## Functional requirements

- A shopper browses, filters, adds to a bag and checks out as a guest.
- Starting checkout holds the stock for a fixed time (15 minutes by default).
- A hold that runs out gives the stock back without anyone doing anything.
- An order becomes `paid` only after a webhook with a valid signature and the right amount.
- Coming back from Paystack's page changes nothing. The order page just reads the status.
- An admin signs in with a password, edits products, adds or removes units, and moves paid orders forward.

## Non-functional requirements

- **Correct under concurrency.** Proven by tests against real PostgreSQL, not by reasoning alone.
- **Idempotent.** Sending the same webhook or the same checkout again has no extra effect.
- **Light first view.** The hero must be useful on a 3G phone before any 3D is fetched.
- **Readable.** A student can open any file and say what it does.

## Two extra order states the flow needs

The required flow is pending → paid → packed → shipped → delivered. Two endings are needed for honesty:

- `expired`: the hold ran out and no money arrived.
- `refund_due`: money did arrive but the order can't be fulfilled (paid too late and the watch is gone,
  or the amount is wrong). A person must refund it.

## Non-goals

Customer accounts, email, refunds through the API, discount codes, reviews, image upload, multiple
currencies, courier integration, AI photo-to-3D. The last two are on the roadmap in
[08-limitations.md](08-limitations.md).
