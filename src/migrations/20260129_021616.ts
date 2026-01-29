import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "shipping_cost" numeric DEFAULT 150 NOT NULL;
  ALTER TABLE "site_settings" ADD COLUMN "shipping_free_shipping_threshold" numeric DEFAULT 0;
  ALTER TABLE "site_settings" ADD COLUMN "tax_rate" numeric DEFAULT 16 NOT NULL;
  ALTER TABLE "site_settings" ADD COLUMN "tax_included" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "shipping_cost";
  ALTER TABLE "site_settings" DROP COLUMN "shipping_free_shipping_threshold";
  ALTER TABLE "site_settings" DROP COLUMN "tax_rate";
  ALTER TABLE "site_settings" DROP COLUMN "tax_included";`)
}
