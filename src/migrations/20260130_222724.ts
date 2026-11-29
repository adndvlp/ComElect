import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ 
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_cart_items_personalization_type') THEN
      CREATE TYPE "public"."enum_cart_items_personalization_type" AS ENUM('standard', 'official');
    END IF;
  END $$;
  
  ALTER TABLE "cart_items" ADD COLUMN IF NOT EXISTS "personalization_type" "enum_cart_items_personalization_type";
  ALTER TABLE "cart_items" ADD COLUMN IF NOT EXISTS "personalization_name" varchar;
  ALTER TABLE "cart_items" ADD COLUMN IF NOT EXISTS "personalization_number" varchar;
  ALTER TABLE "cart_items" ADD COLUMN IF NOT EXISTS "personalization_price" numeric;
  
  DO $$ 
  BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'personalization_type') THEN
      ALTER TABLE "products" DROP COLUMN "personalization_type";
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cart_items' AND column_name = 'customization_name') THEN
      ALTER TABLE "cart_items" DROP COLUMN "customization_name";
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cart_items' AND column_name = 'customization_number') THEN
      ALTER TABLE "cart_items" DROP COLUMN "customization_number";
    END IF;
  END $$;
  
  DROP TYPE IF EXISTS "public"."enum_products_personalization_type";`);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_personalization_type" AS ENUM('standard', 'official');
  ALTER TABLE "products" ADD COLUMN "personalization_type" "enum_products_personalization_type";
  ALTER TABLE "cart_items" ADD COLUMN "customization_name" varchar;
  ALTER TABLE "cart_items" ADD COLUMN "customization_number" varchar;
  ALTER TABLE "cart_items" DROP COLUMN "personalization_type";
  ALTER TABLE "cart_items" DROP COLUMN "personalization_name";
  ALTER TABLE "cart_items" DROP COLUMN "personalization_number";
  ALTER TABLE "cart_items" DROP COLUMN "personalization_price";
  DROP TYPE "public"."enum_cart_items_personalization_type";`);
}
