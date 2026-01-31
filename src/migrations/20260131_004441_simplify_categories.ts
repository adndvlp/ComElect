import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   -- Remove foreign key constraints if they exist
  ALTER TABLE "categories" DROP CONSTRAINT IF EXISTS "categories_image_id_media_id_fk";
  ALTER TABLE "categories" DROP CONSTRAINT IF EXISTS "categories_parent_id_categories_id_fk";
  
  -- Remove indexes if they exist
  DROP INDEX IF EXISTS "categories_image_idx";
  DROP INDEX IF EXISTS "categories_parent_idx";
  
  -- Drop columns if they exist
  ALTER TABLE "categories" DROP COLUMN IF EXISTS "type";
  ALTER TABLE "categories" DROP COLUMN IF EXISTS "image_id";
  ALTER TABLE "categories" DROP COLUMN IF EXISTS "parent_id";
  ALTER TABLE "categories" DROP COLUMN IF EXISTS "order";
  
  -- Drop enum type if it exists
  DROP TYPE IF EXISTS "public"."enum_categories_type";`);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_categories_type" AS ENUM('general', 'selecciones', 'clubes-europa', 'clubes-america', 'jugadores', 'epoca', 'liga');
  ALTER TABLE "categories" ADD COLUMN "type" "enum_categories_type" DEFAULT 'general' NOT NULL;
  ALTER TABLE "categories" ADD COLUMN "image_id" integer;
  ALTER TABLE "categories" ADD COLUMN "parent_id" integer;
  ALTER TABLE "categories" ADD COLUMN "order" numeric DEFAULT 0;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "categories_image_idx" ON "categories" USING btree ("image_id");
  CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");`);
}
