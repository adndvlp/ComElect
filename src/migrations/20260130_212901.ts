import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "personalization_standard_price" numeric DEFAULT 0;
  ALTER TABLE "products" ADD COLUMN "personalization_official_price" numeric DEFAULT 0;
  ALTER TABLE "products" DROP COLUMN "personalization_price";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "personalization_price" numeric DEFAULT 0;
  ALTER TABLE "products" DROP COLUMN "personalization_standard_price";
  ALTER TABLE "products" DROP COLUMN "personalization_official_price";`)
}
