-- A pending order whose hold has not expired IS the stock hold. Nothing else stores "reserved".
ALTER TABLE orders
  ADD COLUMN checkout_key    UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN request_hash    TEXT NOT NULL DEFAULT '',
  ADD COLUMN hold_expires_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Why an order ended up in refund_due, for the admin.
  ADD COLUMN status_note     TEXT;

ALTER TABLE orders
  ALTER COLUMN checkout_key DROP DEFAULT,
  ALTER COLUMN request_hash DROP DEFAULT,
  ALTER COLUMN hold_expires_at DROP DEFAULT;

ALTER TABLE orders DROP CONSTRAINT orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'paid', 'packed', 'shipped', 'delivered', 'expired', 'refund_due'));

-- One bag can have only one open order, so a double click can't hold stock twice.
CREATE UNIQUE INDEX one_pending_order_per_bag ON orders (checkout_key) WHERE status = 'pending';

-- Finding live holds must stay quick as finished orders pile up.
CREATE INDEX orders_live_holds ON orders (hold_expires_at) WHERE status = 'pending';
