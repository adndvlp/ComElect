import { type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    CREATE TABLE commerce_event_source (
      singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
      id uuid NOT NULL DEFAULT gen_random_uuid()
    );
    INSERT INTO commerce_event_source DEFAULT VALUES;

    CREATE TABLE commerce_outbox (
      sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
      write_transaction uuid NOT NULL,
      event_type text NOT NULL,
      subject text NOT NULL,
      data jsonb NOT NULL,
      occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      attempts integer NOT NULL DEFAULT 0,
      next_attempt_at timestamptz NOT NULL DEFAULT now(),
      lease uuid,
      UNIQUE (write_transaction, event_type, subject)
    );
    CREATE INDEX commerce_outbox_due ON commerce_outbox (next_attempt_at, sequence);

    CREATE FUNCTION comelect_emit_event(kind text, resource text, body jsonb) RETURNS void LANGUAGE plpgsql AS $$
    DECLARE write_id uuid;
    BEGIN
      -- A transaction-local UUID also stays distinct from pending events after a database restore.
      write_id := coalesce(nullif(current_setting('comelect.event_transaction', true), ''),
        set_config('comelect.event_transaction', gen_random_uuid()::text, true))::uuid;
      INSERT INTO commerce_outbox (write_transaction, event_type, subject, data) VALUES (write_id, kind, resource, body)
      ON CONFLICT (write_transaction, event_type, subject) DO UPDATE SET data = excluded.data
      WHERE commerce_outbox.data IS DISTINCT FROM excluded.data;
    END
    $$;

    CREATE FUNCTION comelect_emit_product(product integer) RETURNS void LANGUAGE sql AS $$
      SELECT comelect_emit_event('commerce.product.updated.v1', 'product:' || product,
        jsonb_build_object('productId', product))
    $$;

    CREATE FUNCTION comelect_emit_stock(product integer, variant integer, physical numeric, reserved integer)
    RETURNS void LANGUAGE sql AS $$
      SELECT comelect_emit_event('commerce.stock.changed.v1', 'variant:' || variant,
        jsonb_build_object('productId', product, 'variantId', variant,
          'onHand', floor(coalesce(physical, 0)), 'available', floor(coalesce(physical, 0)) - reserved))
    $$;

    CREATE FUNCTION comelect_product_events() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE base integer;
    BEGIN
      IF TG_OP = 'INSERT' OR
        to_jsonb(NEW) - ARRAY['stock', 'commerce_reserved', 'updated_at', 'stripe_product_id', 'stripe_price_id'] IS DISTINCT FROM
        to_jsonb(OLD) - ARRAY['stock', 'commerce_reserved', 'updated_at', 'stripe_product_id', 'stripe_price_id']
      THEN
        PERFORM comelect_emit_product(NEW.id);
      END IF;

      IF TG_OP = 'INSERT' OR (NEW.stock, NEW.commerce_reserved) IS DISTINCT FROM (OLD.stock, OLD.commerce_reserved) THEN
        SELECT id INTO STRICT base FROM product_variants WHERE product_id = NEW.id AND is_base;
        PERFORM comelect_emit_stock(NEW.id, base, NEW.stock, NEW.commerce_reserved);
      END IF;
      RETURN NULL;
    END $$;
    -- The existing comelect_product_base trigger runs first and supplies the base variant.
    CREATE TRIGGER comelect_product_events AFTER INSERT OR UPDATE ON products
      FOR EACH ROW EXECUTE FUNCTION comelect_product_events();

    CREATE FUNCTION comelect_variant_events() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP = 'INSERT' AND NEW.is_base IS TRUE THEN RETURN NULL; END IF;

      IF TG_OP = 'INSERT' OR
        to_jsonb(NEW) - ARRAY['stock', 'reserved', 'updated_at'] IS DISTINCT FROM
        to_jsonb(OLD) - ARRAY['stock', 'reserved', 'updated_at']
      THEN
        PERFORM comelect_emit_product(NEW.product_id);
      END IF;

      IF NEW.is_base IS NOT TRUE AND
        (TG_OP = 'INSERT' OR (NEW.stock, NEW.reserved) IS DISTINCT FROM (OLD.stock, OLD.reserved))
      THEN
        PERFORM comelect_emit_stock(NEW.product_id, NEW.id, NEW.stock, NEW.reserved);
      END IF;
      RETURN NULL;
    END $$;
    CREATE TRIGGER comelect_variant_events AFTER INSERT OR UPDATE ON product_variants
      FOR EACH ROW EXECUTE FUNCTION comelect_variant_events();

    CREATE FUNCTION comelect_product_child_events() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      parent integer := coalesce(NEW._parent_id, OLD._parent_id);
      product integer := parent;
    BEGIN
      IF TG_TABLE_NAME = 'product_variants_options' THEN
        SELECT product_id INTO product FROM product_variants WHERE id = parent;
      END IF;
      IF EXISTS (SELECT 1 FROM products WHERE id = product) THEN
        PERFORM comelect_emit_product(product);
      END IF;
      RETURN NULL;
    END $$;
    CREATE TRIGGER comelect_product_images_events AFTER INSERT OR UPDATE OR DELETE ON products_images
      FOR EACH ROW EXECUTE FUNCTION comelect_product_child_events();
    CREATE TRIGGER comelect_product_sizes_events AFTER INSERT OR UPDATE OR DELETE ON products_sizes
      FOR EACH ROW EXECUTE FUNCTION comelect_product_child_events();
    CREATE TRIGGER comelect_product_options_events AFTER INSERT OR UPDATE OR DELETE ON product_variants_options
      FOR EACH ROW EXECUTE FUNCTION comelect_product_child_events();

    CREATE FUNCTION comelect_order_events() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      resource text := 'order:' || NEW.id;
      amount jsonb;
      settled text[] := ARRAY['completed', 'paid', 'partially_refunded', 'refunded'];
    BEGIN
      amount := jsonb_build_object('orderId', NEW.id, 'amountMinor', NEW.total_minor, 'currency', upper(NEW.currency));
      IF TG_OP = 'INSERT' THEN
        PERFORM comelect_emit_event('commerce.order.created.v1', resource, amount);
      ELSIF NEW.payment_status::text = ANY(settled) AND NOT (OLD.payment_status::text = ANY(settled)) THEN
        PERFORM comelect_emit_event('commerce.order.paid.v1', resource, amount);
      END IF;
      IF TG_OP = 'UPDATE' AND NEW.status IN ('shipped', 'delivered') AND OLD.status NOT IN ('shipped', 'delivered') THEN
        PERFORM comelect_emit_event('commerce.order.fulfilled.v1', resource,
          jsonb_build_object('orderId', NEW.id, 'status', NEW.status));
      END IF;
      RETURN NULL;
    END $$;
    CREATE TRIGGER comelect_order_events AFTER INSERT OR UPDATE OF payment_status, status ON orders
      FOR EACH ROW EXECUTE FUNCTION comelect_order_events();
  `);
}

export async function down() {
  throw new Error("Restore a pre-F6 backup to reverse the event migration and preserve delivery state.");
}
