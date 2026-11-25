-- Every payment webhook we have handled. The UNIQUE rule is what makes webhooks idempotent:
-- the second copy of an event can't be inserted.
CREATE TABLE payment_events (
  id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_type     TEXT NOT NULL,
  -- Text, because Paystack ids can be larger than a JavaScript number can hold exactly.
  transaction_id TEXT NOT NULL,
  reference      TEXT NOT NULL,
  payload        JSONB NOT NULL,
  received_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (event_type, transaction_id)
);
