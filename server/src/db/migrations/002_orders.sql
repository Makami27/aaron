-- Orders and what was bought. Names and prices are copied so later edits can't change old orders.
CREATE TABLE orders (
  id                INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Shared with Paystack. Random, so it also works as the buyer's private link.
  reference         TEXT NOT NULL UNIQUE,
  status            TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'paid', 'packed', 'shipped', 'delivered')),
  customer_name     TEXT NOT NULL,
  email             TEXT NOT NULL,
  phone             TEXT NOT NULL,
  address           TEXT NOT NULL,
  city              TEXT NOT NULL,
  state             TEXT NOT NULL,
  total_kobo        INTEGER NOT NULL CHECK (total_kobo > 0),
  authorization_url TEXT,
  paid_at           TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  order_id        INTEGER NOT NULL REFERENCES orders (id),
  product_id      INTEGER NOT NULL REFERENCES products (id),
  product_name    TEXT NOT NULL,
  unit_price_kobo INTEGER NOT NULL CHECK (unit_price_kobo > 0),
  quantity        INTEGER NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, product_id)
);
CREATE INDEX order_items_product_id ON order_items (product_id);
