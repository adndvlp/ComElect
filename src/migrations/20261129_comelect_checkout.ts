import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    ALTER TYPE enum_orders_payment_status ADD VALUE IF NOT EXISTS 'processing';
    ALTER TYPE enum_orders_payment_status ADD VALUE IF NOT EXISTS 'paid';
    ALTER TYPE enum_orders_payment_status ADD VALUE IF NOT EXISTS 'canceled';
    ALTER TYPE enum_orders_payment_status ADD VALUE IF NOT EXISTS 'partially_refunded';
    ALTER TABLE orders ADD COLUMN currency varchar DEFAULT 'MXN',
      ADD COLUMN total_minor numeric, ADD COLUMN price_snapshot jsonb,
      ADD COLUMN requires_payment_review boolean DEFAULT false,
      ADD COLUMN shipping_address_recipient varchar, ADD COLUMN shipping_address_phone varchar;
    ALTER TABLE orders_items ADD COLUMN size varchar;
    ALTER TABLE site_settings ADD COLUMN commerce_reservation_minutes numeric DEFAULT 60,
      ADD COLUMN commerce_product_tax_bps numeric DEFAULT 1600,
      ADD COLUMN commerce_shipping_tax_bps numeric DEFAULT 1600;
    ALTER TABLE products ADD COLUMN commerce_reserved integer NOT NULL DEFAULT 0,
      ADD CONSTRAINT products_commerce_stock CHECK (commerce_reserved >= 0 AND stock >= commerce_reserved);
    CREATE TABLE comelect_installation (id integer PRIMARY KEY CHECK (id = 1));
    CREATE TABLE commerce_quotes (
      id uuid PRIMARY KEY, owner text NOT NULL, snapshot jsonb NOT NULL, expires_at timestamptz NOT NULL
    );
    CREATE INDEX commerce_quotes_expiry ON commerce_quotes (expires_at);
    CREATE TABLE commerce_checkouts (
      id uuid PRIMARY KEY REFERENCES commerce_quotes(id), owner text NOT NULL,
      order_id integer NOT NULL UNIQUE REFERENCES orders(id),
      retry_key uuid NOT NULL, request_hash text NOT NULL,
      provider_intent_id text UNIQUE, provider_refunded_minor integer NOT NULL DEFAULT 0,
      reservation_state text NOT NULL DEFAULT 'held' CHECK (reservation_state IN ('held','consumed','released')),
      expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
      next_check_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (owner, retry_key)
    );
    CREATE INDEX commerce_checkouts_reconcile ON commerce_checkouts (next_check_at, expires_at)
      WHERE reservation_state = 'held';
    CREATE TABLE commerce_reserved_products (
      checkout_id uuid NOT NULL REFERENCES commerce_checkouts(id),
      product_id integer NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
      quantity integer NOT NULL CHECK (quantity > 0), PRIMARY KEY (checkout_id, product_id)
    );
    CREATE INDEX commerce_reserved_products_product ON commerce_reserved_products (product_id);
    CREATE TABLE commerce_payment_events (
      id text PRIMARY KEY, checkout_id uuid NOT NULL REFERENCES commerce_checkouts(id),
      event_type text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
    DROP TABLE commerce_payment_events, commerce_reserved_products, commerce_checkouts, commerce_quotes, comelect_installation;
    ALTER TABLE products DROP COLUMN commerce_reserved;
    ALTER TABLE site_settings DROP COLUMN commerce_reservation_minutes,
      DROP COLUMN commerce_product_tax_bps, DROP COLUMN commerce_shipping_tax_bps;
    ALTER TABLE orders DROP COLUMN currency, DROP COLUMN total_minor,
      DROP COLUMN price_snapshot, DROP COLUMN requires_payment_review,
      DROP COLUMN shipping_address_recipient, DROP COLUMN shipping_address_phone;
    ALTER TABLE orders_items DROP COLUMN size;
  `);
}
