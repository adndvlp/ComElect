import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ 
  BEGIN
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_products_personalization_type') THEN
      ALTER TABLE "products" ALTER COLUMN "personalization_type" SET DATA TYPE text;
      DROP TYPE "public"."enum_products_personalization_type";
    END IF;
  END $$;
  
  DO $$ 
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_products_personalization_type') THEN
      CREATE TYPE "public"."enum_products_personalization_type" AS ENUM('standard', 'official');
    END IF;
  END $$;
  
  ALTER TABLE "products" ALTER COLUMN "personalization_type" SET DATA TYPE "public"."enum_products_personalization_type" USING "personalization_type"::"public"."enum_products_personalization_type";`);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_products_personalization_type" ADD VALUE 'both';`);
}
