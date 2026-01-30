import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_items_personalization_type" AS ENUM('standard', 'official');
  ALTER TABLE "orders_items" ADD COLUMN "personalization_type" "enum_orders_items_personalization_type";
  ALTER TABLE "orders_items" ADD COLUMN "personalization_name" varchar;
  ALTER TABLE "orders_items" ADD COLUMN "personalization_number" varchar;
  ALTER TABLE "orders_items" ADD COLUMN "personalization_price" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders_items" DROP COLUMN "personalization_type";
  ALTER TABLE "orders_items" DROP COLUMN "personalization_name";
  ALTER TABLE "orders_items" DROP COLUMN "personalization_number";
  ALTER TABLE "orders_items" DROP COLUMN "personalization_price";
  DROP TYPE "public"."enum_orders_items_personalization_type";`)
}
