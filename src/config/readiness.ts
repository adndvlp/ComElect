import { readdir } from "node:fs/promises";
import { resolve } from "node:path";
import pg from "pg";

export function databaseProbe(databaseURI: string) {
  return new pg.Client({
    connectionString: databaseURI, connectionTimeoutMillis: 2500, query_timeout: 2500,
    application_name: "comelect-readiness",
  });
}

export async function migrationSchemaReady(connection: Pick<pg.Client, "query">) {
  const files = await readdir(resolve("src/migrations"));
  const expected = files.filter((name) => /^\d{8}_[\w]+\.ts$/.test(name)).map((name) => name.slice(0, -3));
  if (!expected.length) return false;
  const { rows: [schema] } = await connection.query<{ applied: string[]; complete: boolean }>(`
    SELECT coalesce(array_agg(name) FILTER (WHERE batch >= 0), '{}') AS applied,
      to_regclass('users') IS NOT NULL AND to_regclass('products') IS NOT NULL
      AND to_regclass('product_variants') IS NOT NULL AND to_regclass('media') IS NOT NULL
      AND to_regclass('site_settings') IS NOT NULL AND to_regclass('orders') IS NOT NULL
      AND to_regclass('commerce_checkouts') IS NOT NULL AND to_regclass('guest_tracking_mail') IS NOT NULL
      AND to_regclass('commerce_outbox') IS NOT NULL AND to_regclass('commerce_event_source') IS NOT NULL AS complete
    FROM payload_migrations
  `);
  const applied = new Set(schema.applied);
  return schema.complete && expected.every((name) => applied.has(name));
}

export async function databaseReady(databaseURI: string) {
  const connection = databaseProbe(databaseURI);
  try {
    await connection.connect();
    return await migrationSchemaReady(connection);
  } catch {
    return false;
  } finally {
    await connection.end().catch(() => {});
  }
}
