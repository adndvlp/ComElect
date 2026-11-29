import { type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    ALTER TABLE site_settings
      ADD COLUMN branding_name varchar DEFAULT 'ComElect',
      ADD COLUMN branding_logo_id integer REFERENCES media(id) ON DELETE SET NULL,
      ADD COLUMN branding_favicon_id integer REFERENCES media(id) ON DELETE SET NULL,
      ADD COLUMN branding_accent varchar DEFAULT '#267875', ADD COLUMN branding_font varchar DEFAULT 'system',
      ADD COLUMN region_locale varchar DEFAULT 'es-MX', ADD COLUMN region_country varchar DEFAULT 'MX',
      ADD COLUMN region_currency varchar NOT NULL DEFAULT 'MXN', ADD COLUMN shipping_currency varchar NOT NULL DEFAULT 'MXN',
      ADD COLUMN policies_privacy varchar, ADD COLUMN policies_shipping varchar,
      ADD COLUMN policies_returns varchar, ADD COLUMN policies_terms varchar,
      ADD CONSTRAINT matching_shipping_currency CHECK (shipping_currency = region_currency),
      ADD CONSTRAINT supported_store_currency CHECK (region_currency IN ('MXN','USD','JPY'));
    CREATE INDEX site_settings_branding_logo_idx ON site_settings(branding_logo_id);
    CREATE INDEX site_settings_branding_favicon_idx ON site_settings(branding_favicon_id);

    CREATE TABLE product_variants (
      id serial PRIMARY KEY, product_id integer NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
      sku varchar NOT NULL UNIQUE, price_minor numeric NOT NULL CHECK (price_minor BETWEEN 0 AND 99999999 AND price_minor = trunc(price_minor)),
      currency varchar NOT NULL DEFAULT 'MXN' CHECK (currency IN ('MXN','USD','JPY')),
      stock numeric NOT NULL DEFAULT 0, reserved integer NOT NULL DEFAULT 0,
      is_active boolean DEFAULT true, is_base boolean DEFAULT false, options_key varchar NOT NULL DEFAULT '[]',
      updated_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (product_id, options_key), CHECK (stock = trunc(stock) AND stock <= 99999999 AND reserved >= 0 AND stock >= reserved)
    );
    CREATE UNIQUE INDEX product_variants_base_idx ON product_variants(product_id) WHERE is_base;
    CREATE INDEX product_variants_product_idx ON product_variants(product_id);
    CREATE TABLE product_variants_options (
      id varchar PRIMARY KEY, _order integer NOT NULL, _parent_id integer NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
      name varchar NOT NULL, value varchar NOT NULL
    );
    CREATE INDEX product_variants_options_parent_idx ON product_variants_options(_parent_id);
    CREATE INDEX product_variants_options_order_idx ON product_variants_options(_order);
    ALTER TABLE payload_locked_documents_rels ADD COLUMN product_variants_id integer REFERENCES product_variants(id) ON DELETE CASCADE;
    CREATE INDEX payload_locked_documents_rels_product_variants_id_idx ON payload_locked_documents_rels(product_variants_id);

    ALTER TABLE products ADD COLUMN catalog_currency varchar NOT NULL DEFAULT 'MXN';
    INSERT INTO product_variants (product_id, sku, price_minor, currency, is_base)
      SELECT id, 'BASE-' || id, round(price * 100), 'MXN', true FROM products;
    CREATE FUNCTION comelect_add_base_variant() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE base_currency text;
    BEGIN
      PERFORM pg_advisory_xact_lock(95621312);
      SELECT region_currency INTO base_currency FROM site_settings ORDER BY id LIMIT 1;
      NEW.catalog_currency := coalesce(base_currency, 'MXN');
      RETURN NEW;
    END $$;
    CREATE TRIGGER comelect_product_currency BEFORE INSERT ON products
      FOR EACH ROW EXECUTE FUNCTION comelect_add_base_variant();
    CREATE FUNCTION comelect_sync_base_variant() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP = 'INSERT' THEN
        INSERT INTO product_variants(product_id, sku, price_minor, currency, is_base)
          VALUES(NEW.id, 'BASE-' || NEW.id, round(NEW.price * CASE WHEN NEW.catalog_currency = 'JPY' THEN 1 ELSE 100 END),
            NEW.catalog_currency, true);
      ELSIF NEW.price IS DISTINCT FROM OLD.price THEN
        UPDATE product_variants SET price_minor = round(NEW.price * CASE WHEN currency = 'JPY' THEN 1 ELSE 100 END)
          WHERE product_id = NEW.id AND is_base AND currency = NEW.catalog_currency;
      END IF;
      RETURN NEW;
    END $$;
    CREATE TRIGGER comelect_product_base AFTER INSERT OR UPDATE OF price ON products
      FOR EACH ROW EXECUTE FUNCTION comelect_sync_base_variant();
    CREATE FUNCTION comelect_guard_base_currency() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      PERFORM pg_advisory_xact_lock(95621312);
      IF NEW.region_currency <> (CASE WHEN TG_OP = 'INSERT' THEN 'MXN' ELSE OLD.region_currency END)
        AND EXISTS(SELECT 1 FROM products WHERE is_active IS TRUE) THEN
        RAISE EXCEPTION 'Archive active catalog before changing the base currency' USING ERRCODE = '23514';
      END IF;
      RETURN NEW;
    END $$;
    CREATE TRIGGER comelect_store_currency BEFORE INSERT OR UPDATE OF region_currency ON site_settings
      FOR EACH ROW EXECUTE FUNCTION comelect_guard_base_currency();
    CREATE FUNCTION comelect_lock_catalog() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      PERFORM pg_advisory_xact_lock(95621312);
      RETURN NULL;
    END $$;
    CREATE TRIGGER comelect_product_active_currency BEFORE UPDATE OF is_active ON products
      FOR EACH STATEMENT EXECUTE FUNCTION comelect_lock_catalog();

    ALTER TABLE cart_items ADD COLUMN variant_id integer REFERENCES product_variants(id) ON DELETE SET NULL;
    ALTER TABLE orders_items ADD COLUMN variant_id integer REFERENCES product_variants(id) ON DELETE SET NULL,
      ADD COLUMN title_snapshot varchar, ADD COLUMN sku_snapshot varchar;
    CREATE INDEX cart_items_variant_id_idx ON cart_items(variant_id);
    CREATE INDEX orders_items_variant_id_idx ON orders_items(variant_id);
    UPDATE orders SET currency = 'MXN' WHERE currency IS NULL;
    UPDATE orders SET total_minor = round(total * 100) WHERE total_minor IS NULL AND currency = 'MXN';
    UPDATE orders_items item SET
      title_snapshot = coalesce(o.price_snapshot->'lines'->(item._order - 1)->>'title', p.title),
      variant_id = v.id,
      sku_snapshot = coalesce(o.price_snapshot->'lines'->(item._order - 1)->>'sku', v.sku)
      FROM products p JOIN product_variants v ON v.product_id = p.id AND v.is_base, orders o
      WHERE item.product_id = p.id AND item._parent_id = o.id;
    CREATE TABLE commerce_reserved_variants (
      checkout_id uuid NOT NULL REFERENCES commerce_checkouts(id),
      variant_id integer NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
      quantity integer NOT NULL CHECK(quantity > 0), PRIMARY KEY(checkout_id, variant_id)
    );
    CREATE INDEX commerce_reserved_variants_variant_idx ON commerce_reserved_variants(variant_id);

    CREATE TABLE guest_tracking_tokens (
      digest varchar PRIMARY KEY, order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      expires_at timestamptz NOT NULL, revoked_at timestamptz
    );
    CREATE INDEX guest_tracking_tokens_order_idx ON guest_tracking_tokens(order_id);
    CREATE TABLE guest_tracking_mail (
      order_id integer PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
      requested_at timestamptz NOT NULL DEFAULT now(), next_attempt_at timestamptz NOT NULL DEFAULT now(),
      attempts integer NOT NULL DEFAULT 0, lease uuid, sent_at timestamptz
    );
    CREATE INDEX guest_tracking_mail_pending ON guest_tracking_mail(next_attempt_at) WHERE sent_at IS NULL;
  `);
}

export async function down() {
  throw new Error("Restore a pre-F2 database backup to reverse the catalog and tracking data migration.");
}
