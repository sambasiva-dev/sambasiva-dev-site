-- Runs on the primary only. Streaming replication copies it to the replica.
-- The application generates the id, so no database default is needed.

CREATE TABLE orders (
    id           UUID        PRIMARY KEY,
    customer_id  TEXT        NOT NULL,
    status       TEXT        NOT NULL,
    total_cents  BIGINT      NOT NULL CHECK (total_cents >= 0),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- "List a customer's orders, newest first" is served by this index on the replica.
CREATE INDEX orders_customer_created_idx ON orders (customer_id, created_at DESC);
