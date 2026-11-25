# 02. Design

## Architecture

```mermaid
flowchart LR
  Browser["Browser<br/>React (Vite) + lazy 3D hero"]
  API["Node + Express<br/>routes → services → queries"]
  DB[("PostgreSQL<br/>products, orders, payment_events")]
  Paystack["Paystack (test mode)"]

  Browser -->|"/api/* JSON"| API
  Browser -->|"static files"| API
  API -->|SQL| DB
  API -->|"initialize transaction"| Paystack
  Browser -->|"pays on Paystack's page"| Paystack
  Paystack -->|"signed webhook (the only proof of payment)"| API
  Paystack -.->|"redirect back (proves nothing)"| Browser
```

One Express app serves the API and the built client. One origin means no CORS and a simple admin cookie.

### The layer rule

| Layer | May do | May not do |
|-------|--------|-----------|
| `routes/` | read the request, call one service, send the response | SQL, business rules |
| `services/` | business rules, transactions | touch `req` / `res` |
| `db/queries/` | SQL | decide anything |

## Data model

```mermaid
erDiagram
  products ||--o{ order_items : "is bought in"
  orders ||--|{ order_items : contains
  orders ||--o{ payment_events : "is paid by"
```

### The main idea: a pending order *is* the hold

There is no `holds` table and no `reserved` counter. A unit is held when an order is `pending` and its
`hold_expires_at` is still in the future:

```
available = products.stock − units in pending orders whose hold has not expired
```

- An expired hold stops counting the moment the clock passes it. No background job is needed for correctness.
- There is no second number that can drift away from the truth.
- `products.stock` only drops when a payment is confirmed.

There is no timer at all. `expired` is worked out when an order is read: pending, and the hold time has
passed. The word `expired` is only written to the row when an order is replaced or its payment could
not be started.

### Tables

**products**

| Column | Constraint | Why |
|--------|-----------|-----|
| `slug` | UNIQUE | It is the URL. Two products can't share one. |
| `price_kobo` | integer, > 0 | Money in the smallest unit. Floats lose kobo. |
| `stock` | integer, ≥ 0 | Last line of defence: the database refuses to oversell even if the code is wrong. |
| `case_metal` | 'steel' or 'gold' | The filter depends on a fixed list. |
| `ground_color` | `#rrggbb` | Each page takes the colour of its stone, so a bad value would break the page. |
| `is_active` | boolean | Products are hidden, never deleted, because old orders point at them. |

**orders**

| Column | Constraint | Why |
|--------|-----------|-----|
| `reference` | UNIQUE | Shared with Paystack. Random, so it also works as the private link to the order. |
| `status` | CHECK list | Typos can't become states. |
| `checkout_key` | UNIQUE while pending | One bag can have only one open order, so a double click can't hold stock twice. |
| `request_hash` | NOT NULL | Tells "same checkout again" from "the shopper changed the bag". |
| `hold_expires_at` | NOT NULL | When the hold ends. |
| `total_kobo` | > 0 | Compared with the amount in the webhook. |

**order_items**

| Column | Constraint | Why |
|--------|-----------|-----|
| `(order_id, product_id)` | UNIQUE | One line per product. |
| `quantity` | > 0 | A negative line would give stock away. |
| `product_name`, `unit_price_kobo` | copied at checkout | Later price edits must not change old orders. |

**payment_events**

| Column | Constraint | Why |
|--------|-----------|-----|
| `(event_type, transaction_id)` | UNIQUE | The idempotency lock. The second copy of an event can't be inserted. |
| `transaction_id` | text | Paystack ids can be larger than a JavaScript number holds exactly. |
| `payload` | JSONB | Evidence when something looks wrong. |

`payment_events.reference` is not a foreign key on purpose. An event for an order we don't know must
still be recorded.

**admin_sessions**: stores a hash of the session token and an expiry. A leaked table gives nobody a session.

## API

Errors always look like `{ "error": { "code": "SOLD_OUT", "message": "…" } }`.

| Method | Path | Body | Success | Errors |
|--------|------|------|---------|--------|
| GET | `/api/health` | | `{ status }` | 500 |
| GET | `/api/products?metal=&size=&inStock=&sort=` | | `{ products }` | 400 |
| GET | `/api/products/:slug` | | `{ product }` | 404 |
| POST | `/api/checkout` | `checkoutKey, customer, items` | 201 `{ reference, authorizationUrl }` | 400, 409 `SOLD_OUT`, 409 `CHECKOUT_IN_PROGRESS`, 502 `PAYMENT_UNAVAILABLE` |
| GET | `/api/orders/:reference` | | `{ order }` | 404 |
| POST | `/api/webhooks/paystack` | raw Paystack event | 200 | 401 bad signature, 500 → Paystack retries |
| POST | `/api/admin/login` | `password` | 204 + cookie | 401, 429 |
| POST | `/api/admin/logout` | | 204 | |
| GET | `/api/admin/products` | | `{ products }` | 401 |
| POST | `/api/admin/products` | product fields | 201 | 400, 409 |
| PUT | `/api/admin/products/:id` | product fields | `{ product }` | 400, 404 |
| POST | `/api/admin/products/:id/stock` | `{ change: -2 }` | `{ product }` | 409 `NOT_ENOUGH_STOCK` (also when the units are held by buyers) |
| GET | `/api/admin/orders` | | `{ orders }` | 401 |
| POST | `/api/admin/orders/:id/advance` | `{ to: "packed" }` | `{ order }` | 409 `INVALID_TRANSITION` |

Stock is changed by a **difference**, not set to a number. If the admin page says 5, a sale makes it 4, and
the admin saves "6", the sale would be erased. "+1" is always safe.

## Order states

```mermaid
stateDiagram-v2
  [*] --> pending: checkout (stock held)
  pending --> paid: verified webhook
  pending --> expired: hold ran out
  expired --> paid: late webhook, stock still free
  pending --> refund_due: wrong amount or no stock
  expired --> refund_due: late webhook, stock gone
  paid --> packed
  packed --> shipped
  shipped --> delivered
```

Only a webhook can create `paid`. Only an admin can do packed, shipped and delivered, one step at a time.

## Sequence: two buyers, one watch

```mermaid
sequenceDiagram
  participant A as Buyer A
  participant B as Buyer B
  participant S as Server
  participant D as PostgreSQL
  par
    A->>S: POST /checkout
    S->>D: BEGIN, SELECT product FOR UPDATE (gets the lock)
  and
    B->>S: POST /checkout
    S->>D: BEGIN, SELECT product FOR UPDATE (waits)
  end
  S->>D: A: available = 1, insert pending order, COMMIT
  Note over D: lock released, B continues with a fresh view
  S->>D: B: available = 1 − 1 held = 0, ROLLBACK
  S-->>A: 201 pay here
  S-->>B: 409 SOLD_OUT
```

## Sequence: the same webhook twice, and a crash

```mermaid
sequenceDiagram
  participant P as Paystack
  participant S as Server
  participant D as PostgreSQL
  P->>S: charge.success (copy 1)
  P->>S: charge.success (copy 2)
  S->>D: 1: INSERT payment_event (ok)
  S->>D: 2: INSERT payment_event (waits for copy 1 to finish)
  S->>D: 1: order → paid, stock − 1, COMMIT
  S-->>P: 1: 200
  S->>D: 2: conflict, nothing inserted, stop
  S-->>P: 2: 200 (already done)
  Note over S,D: If the server dies before COMMIT, the event row<br/>disappears too, so Paystack's retry does the work.
```

The event row and the stock change are in **one transaction**. That is the whole trick: either both
happened or neither did.

## Sequence: paying after the hold ended

```mermaid
sequenceDiagram
  participant A as Buyer A (slow)
  participant B as Buyer B
  participant S as Server
  A->>S: checkout, hold for 15 min
  Note over A: opens the bank app, 15 minutes pass
  B->>S: checkout, gets the released watch
  A->>S: webhook: A's payment succeeded
  S->>S: A's hold is dead and B holds the last unit
  S->>S: A's order → refund_due (B keeps the watch)
```

## Slow connection rule for the hero

1. The HTML itself contains a still copy of the first screen, poster included, so it paints before React.
2. The 3D code and model are fetched only after the page has loaded and the browser is idle.
3. They are not fetched at all when: data saver is on, the connection reports 3G or slower, the poster
   itself downloaded slowly, reduced motion is requested, or WebGL is missing.
4. If the 3D is not ready within 12 seconds, or fails in any way, we stop waiting and the poster stays.
