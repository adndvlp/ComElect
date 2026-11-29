import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "personalization_type" varchar;
  
  DO $$ 
  BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'personalization_price') THEN
      ALTER TABLE "products" DROP COLUMN "personalization_price";
    END IF;
  END $$;`);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "personalization_price" numeric DEFAULT 0;
  ALTER TABLE "products" DROP COLUMN "personalization_type";`);
}
