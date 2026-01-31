import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ 
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_orders_items_personalization_type') THEN
      CREATE TYPE "public"."enum_orders_items_personalization_type" AS ENUM('standard', 'official');
    END IF;
  END $$;
  
  ALTER TABLE "orders_items" ADD COLUMN IF NOT EXISTS "personalization_type" "enum_orders_items_personalization_type";
  ALTER TABLE "orders_items" ADD COLUMN IF NOT EXISTS "personalization_name" varchar;
  ALTER TABLE "orders_items" ADD COLUMN IF NOT EXISTS "personalization_number" varchar;
  ALTER TABLE "orders_items" ADD COLUMN IF NOT EXISTS "personalization_price" numeric;`);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders_items" DROP COLUMN "personalization_type";
  ALTER TABLE "orders_items" DROP COLUMN "personalization_name";
  ALTER TABLE "orders_items" DROP COLUMN "personalization_number";
  ALTER TABLE "orders_items" DROP COLUMN "personalization_price";
  DROP TYPE "public"."enum_orders_items_personalization_type";`);
}
