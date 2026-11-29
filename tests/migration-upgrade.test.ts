// @vitest-environment node
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import pg from "pg";
import { describe, expect, it } from "vitest";
import { databaseReady } from "@/src/config/readiness";

const database = process.env.COMMERCE_TEST_DATABASE;
const run = promisify(execFile);

describe.skipIf(!database)("upgrade with historical rows", () => {
  it("upgrades an F1 schema and preserves legacy order amounts, stock and sizing on repeated migrations", async () => {
    const connection = new URL(database!);
    if (connection.hostname !== "127.0.0.1" || !/^\/comelect_(ci|f[1-4]\w*)$/.test(connection.pathname)) {
      throw new Error("Upgrade verification requires an isolated loopback database.");
    }
    const admin = new pg.Client({ connectionString: database });
    const name = "comelect_upgrade_" + randomUUID().replaceAll("-", "");
    connection.pathname = "/" + name;
    const old = new pg.Client({ connectionString: connection.href });
    await admin.connect();
    let created = false;
    try {
      await admin.query(`CREATE DATABASE "${name}"`);
      created = true;
      await old.connect();
      const env: NodeJS.ProcessEnv = {
        ...process.env, DATABASE_URI: connection.href, PAYLOAD_SECRET: "comelect-upgrade-test-secret-0000",
        APP_URL: "http://127.0.0.1:3000", PAYMENT_PROVIDER: "none", STORAGE_DRIVER: "local",
        MEDIA_PUBLIC_URL: "", SMTP_URL: "", MAIL_FROM: "",
      };
      await run(process.execPath, ["--import", "tsx", "tests/fixtures/migrate-f1.ts"], { env });
      expect(await databaseReady(connection.href)).toBe(false);
      await old.query(`
        INSERT INTO products (title,slug,description,price,stock,is_active)
          VALUES ('Synthetic historical product','historical-product','{}'::jsonb,117.43,7,true);
        INSERT INTO products_sizes (id,_order,_parent_id,size)
          SELECT 'historical-m',1,id,'M' FROM products WHERE slug='historical-product'
          UNION ALL SELECT 'historical-l',2,id,'L' FROM products WHERE slug='historical-product';
        INSERT INTO orders (order_number,subtotal,shipping,tax,total,shipping_address_street,shipping_address_city,
          shipping_address_state,shipping_address_zip_code,shipping_address_country,payment_status,status,currency)
          VALUES ('ORD-HISTORICAL',117.43,15,18.27,132.43,'Calle Sintética','Ciudad','CDMX','06000','MX','completed','delivered',NULL);
        INSERT INTO orders_items (id,_order,_parent_id,product_id,quantity,price)
          SELECT 'historical-item',1,o.id,p.id,1,117.43 FROM products p CROSS JOIN orders o
          WHERE p.slug='historical-product' AND o.order_number='ORD-HISTORICAL';
      `);
      for (let attempt = 0; attempt < 2; attempt += 1) {
        await run(process.execPath, ["scripts/migrate.mjs"], { env });
        expect(await databaseReady(connection.href)).toBe(true);
        const { rows } = await old.query(`
          SELECT o.currency, o.total::float8, o.total_minor::int, o.subtotal::float8, o.shipping::float8, o.tax::float8,
            o.payment_status, o.status, i.title_snapshot, i.price::float8, v.price_minor::int AS variant_price,
            v.currency AS variant_currency, v.is_base, p.stock::int,
            (SELECT count(*)::int FROM product_variants WHERE product_id=p.id) AS variants,
            (SELECT count(*)::int FROM products_sizes WHERE _parent_id=p.id) AS sizes
          FROM orders o JOIN orders_items i ON i._parent_id=o.id JOIN products p ON p.id=i.product_id
          JOIN product_variants v ON v.id=i.variant_id
          WHERE o.order_number='ORD-HISTORICAL'
        `);
        expect(rows).toEqual([{
          currency: "MXN", total: 132.43, total_minor: 13243, subtotal: 117.43, shipping: 15, tax: 18.27,
          payment_status: "completed", status: "delivered", title_snapshot: "Synthetic historical product",
          price: 117.43, variant_price: 11743, variant_currency: "MXN", is_base: true, stock: 7, variants: 1, sizes: 2,
        }]);
      }
    } finally {
      await old.end().catch(() => {});
      try {
        if (created) await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
      } finally {
        await admin.end();
      }
    }
  }, 60_000);
});
