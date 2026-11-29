import { MigrateUpArgs, MigrateDownArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ 
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_products_personalization_type') THEN
      CREATE TYPE "public"."enum_products_personalization_type" AS ENUM('standard', 'official', 'both');
    END IF;
  END $$;

  ALTER TABLE IF EXISTS "restoration_orders_photos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE IF EXISTS "restoration_orders_before_after_photos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE IF EXISTS "restoration_orders" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE IF EXISTS "restauracion_page_transformation_gallery" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE IF EXISTS "restauracion_page" DISABLE ROW LEVEL SECURITY;
  DROP TABLE IF EXISTS "restoration_orders_photos" CASCADE;
  DROP TABLE IF EXISTS "restoration_orders_before_after_photos" CASCADE;
  DROP TABLE IF EXISTS "restoration_orders" CASCADE;
  DROP TABLE IF EXISTS "restauracion_page_transformation_gallery" CASCADE;
  DROP TABLE IF EXISTS "restauracion_page" CASCADE;
  
  DO $$ 
  BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payload_locked_documents_rels_restoration_orders_fk') THEN
      ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_restoration_orders_fk";
    END IF;
  END $$;
  
  DROP INDEX IF EXISTS "payload_locked_documents_rels_restoration_orders_id_idx";
  ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "allows_personalization" boolean DEFAULT false;
  ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "personalization_standard_price" numeric DEFAULT 0;
  ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "personalization_official_price" numeric DEFAULT 0;
  
  DO $$ 
  BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payload_locked_documents_rels' AND column_name = 'restoration_orders_id') THEN
      ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "restoration_orders_id";
    END IF;
  END $$;
  
  DO $$ 
  BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'site_settings' AND column_name = 'tax_rate') THEN
      ALTER TABLE "site_settings" DROP COLUMN "tax_rate";
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'site_settings' AND column_name = 'tax_included') THEN
      ALTER TABLE "site_settings" DROP COLUMN "tax_included";
    END IF;
  END $$;
  
  DROP TYPE IF EXISTS "public"."enum_restoration_orders_condition";
  DROP TYPE IF EXISTS "public"."enum_restoration_orders_service_type";
  DROP TYPE IF EXISTS "public"."enum_restoration_orders_status";`);
}

export async function down({
  db,
  payload,
  req,
}: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_restoration_orders_condition" AS ENUM('excelente', 'bueno', 'regular', 'malo');
  CREATE TYPE "public"."enum_restoration_orders_service_type" AS ENUM('costuras', 'limpieza', 'logos', 'telas', 'completa', 'protector');
  CREATE TYPE "public"."enum_restoration_orders_status" AS ENUM('pendiente', 'cotizado', 'aceptado', 'en-proceso', 'completado', 'rechazado');
  CREATE TABLE "restoration_orders_photos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_id" integer NOT NULL,
  	"description" varchar
  );
  
  CREATE TABLE "restoration_orders_before_after_photos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"before_id" integer,
  	"after_id" integer
  );
  
  CREATE TABLE "restoration_orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_name" varchar NOT NULL,
  	"customer_email" varchar NOT NULL,
  	"customer_phone" varchar NOT NULL,
  	"jersey_team" varchar NOT NULL,
  	"jersey_year" varchar,
  	"condition" "enum_restoration_orders_condition" NOT NULL,
  	"service_type" "enum_restoration_orders_service_type" NOT NULL,
  	"description" varchar NOT NULL,
  	"estimated_price" numeric,
  	"status" "enum_restoration_orders_status" DEFAULT 'pendiente' NOT NULL,
  	"requested_at" timestamp(3) with time zone,
  	"quoted_at" timestamp(3) with time zone,
  	"started_at" timestamp(3) with time zone,
  	"completed_at" timestamp(3) with time zone,
  	"notes" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "restauracion_page_transformation_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"before_image_id" integer NOT NULL,
  	"after_image_id" integer NOT NULL,
  	"title" varchar,
  	"description" varchar
  );
  
  CREATE TABLE "restauracion_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "restoration_orders_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "tax_rate" numeric DEFAULT 16 NOT NULL;
  ALTER TABLE "site_settings" ADD COLUMN "tax_included" boolean DEFAULT false;
  ALTER TABLE "restoration_orders_photos" ADD CONSTRAINT "restoration_orders_photos_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "restoration_orders_photos" ADD CONSTRAINT "restoration_orders_photos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."restoration_orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "restoration_orders_before_after_photos" ADD CONSTRAINT "restoration_orders_before_after_photos_before_id_media_id_fk" FOREIGN KEY ("before_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "restoration_orders_before_after_photos" ADD CONSTRAINT "restoration_orders_before_after_photos_after_id_media_id_fk" FOREIGN KEY ("after_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "restoration_orders_before_after_photos" ADD CONSTRAINT "restoration_orders_before_after_photos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."restoration_orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "restauracion_page_transformation_gallery" ADD CONSTRAINT "restauracion_page_transformation_gallery_before_image_id_media_id_fk" FOREIGN KEY ("before_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "restauracion_page_transformation_gallery" ADD CONSTRAINT "restauracion_page_transformation_gallery_after_image_id_media_id_fk" FOREIGN KEY ("after_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "restauracion_page_transformation_gallery" ADD CONSTRAINT "restauracion_page_transformation_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."restauracion_page"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "restoration_orders_photos_order_idx" ON "restoration_orders_photos" USING btree ("_order");
  CREATE INDEX "restoration_orders_photos_parent_id_idx" ON "restoration_orders_photos" USING btree ("_parent_id");
  CREATE INDEX "restoration_orders_photos_photo_idx" ON "restoration_orders_photos" USING btree ("photo_id");
  CREATE INDEX "restoration_orders_before_after_photos_order_idx" ON "restoration_orders_before_after_photos" USING btree ("_order");
  CREATE INDEX "restoration_orders_before_after_photos_parent_id_idx" ON "restoration_orders_before_after_photos" USING btree ("_parent_id");
  CREATE INDEX "restoration_orders_before_after_photos_before_idx" ON "restoration_orders_before_after_photos" USING btree ("before_id");
  CREATE INDEX "restoration_orders_before_after_photos_after_idx" ON "restoration_orders_before_after_photos" USING btree ("after_id");
  CREATE INDEX "restoration_orders_updated_at_idx" ON "restoration_orders" USING btree ("updated_at");
  CREATE INDEX "restoration_orders_created_at_idx" ON "restoration_orders" USING btree ("created_at");
  CREATE INDEX "restauracion_page_transformation_gallery_order_idx" ON "restauracion_page_transformation_gallery" USING btree ("_order");
  CREATE INDEX "restauracion_page_transformation_gallery_parent_id_idx" ON "restauracion_page_transformation_gallery" USING btree ("_parent_id");
  CREATE INDEX "restauracion_page_transformation_gallery_before_image_idx" ON "restauracion_page_transformation_gallery" USING btree ("before_image_id");
  CREATE INDEX "restauracion_page_transformation_gallery_after_image_idx" ON "restauracion_page_transformation_gallery" USING btree ("after_image_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_restoration_orders_fk" FOREIGN KEY ("restoration_orders_id") REFERENCES "public"."restoration_orders"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_restoration_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("restoration_orders_id");
  ALTER TABLE "products" DROP COLUMN "allows_personalization";
  ALTER TABLE "products" DROP COLUMN "personalization_type";
  ALTER TABLE "products" DROP COLUMN "personalization_price";
  DROP TYPE "public"."enum_products_personalization_type";`);
}
