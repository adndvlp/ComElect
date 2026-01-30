import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_cart_items_personalization_type" AS ENUM('standard', 'official');
  ALTER TABLE "cart_items" ADD COLUMN "personalization_type" "enum_cart_items_personalization_type";
  ALTER TABLE "cart_items" ADD COLUMN "personalization_name" varchar;
  ALTER TABLE "cart_items" ADD COLUMN "personalization_number" varchar;
  ALTER TABLE "cart_items" ADD COLUMN "personalization_price" numeric;
  ALTER TABLE "products" DROP COLUMN "personalization_type";
  ALTER TABLE "cart_items" DROP COLUMN "customization_name";
  ALTER TABLE "cart_items" DROP COLUMN "customization_number";
  DROP TYPE "public"."enum_products_personalization_type";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_personalization_type" AS ENUM('standard', 'official');
  ALTER TABLE "products" ADD COLUMN "personalization_type" "enum_products_personalization_type";
  ALTER TABLE "cart_items" ADD COLUMN "customization_name" varchar;
  ALTER TABLE "cart_items" ADD COLUMN "customization_number" varchar;
  ALTER TABLE "cart_items" DROP COLUMN "personalization_type";
  ALTER TABLE "cart_items" DROP COLUMN "personalization_name";
  ALTER TABLE "cart_items" DROP COLUMN "personalization_number";
  ALTER TABLE "cart_items" DROP COLUMN "personalization_price";
  DROP TYPE "public"."enum_cart_items_personalization_type";`)
}
