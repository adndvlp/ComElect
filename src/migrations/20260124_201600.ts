import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "products_sku_idx";
  ALTER TABLE "products" DROP COLUMN "sku";
  ALTER TABLE "products" DROP COLUMN "weight";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "sku" varchar NOT NULL;
  ALTER TABLE "products" ADD COLUMN "weight" numeric;
  CREATE UNIQUE INDEX "products_sku_idx" ON "products" USING btree ("sku");`)
}
