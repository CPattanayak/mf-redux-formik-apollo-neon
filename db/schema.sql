-- db/schema.sql
-- Run once against your Neon database (SQL Editor in the dashboard, or
-- `psql "$DATABASE_URL" -f db/schema.sql`).

CREATE TABLE IF NOT EXISTS customers (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  phone       TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id           BIGSERIAL PRIMARY KEY,
  customer_id  BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  item         TEXT NOT NULL,
  quantity     INT NOT NULL DEFAULT 1,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO customers (name, email, phone)
VALUES ('Jane Doe', 'jane@example.com', '555-0100')
ON CONFLICT (email) DO NOTHING;
