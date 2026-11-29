import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_about_page_values_icon" AS ENUM('shield', 'check', 'users', 'tool', 'award', 'fire');
  CREATE TYPE "public"."enum_about_page_mission_icon" AS ENUM('heart', 'star', 'target', 'trophy');
  CREATE TYPE "public"."enum_about_page_vision_icon" AS ENUM('eye', 'compass', 'rocket', 'globe');
  CREATE TABLE "site_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"social_media_facebook" varchar,
  	"social_media_instagram" varchar,
  	"social_media_twitter" varchar,
  	"social_media_tiktok" varchar,
  	"social_media_whatsapp" varchar,
  	"contact_email" varchar,
  	"contact_phone" varchar,
  	"contact_address" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"seo_keywords" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "about_page_values" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"icon" "enum_about_page_values_icon" NOT NULL
  );
  
  CREATE TABLE "about_page_team" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"role" varchar NOT NULL,
  	"bio" varchar,
  	"image_id" integer,
  	"social_instagram" varchar,
  	"social_linkedin" varchar,
  	"social_twitter" varchar
  );
  
  CREATE TABLE "about_page_stats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"number" varchar NOT NULL,
  	"label" varchar NOT NULL
  );
  
  CREATE TABLE "about_page_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL,
  	"caption" varchar
  );
  
  CREATE TABLE "about_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_title" varchar DEFAULT 'Nuestra Historia' NOT NULL,
  	"hero_subtitle" varchar DEFAULT 'Más que jerseys, creamos experiencias que conectan pasiones' NOT NULL,
  	"hero_background_image_id" integer,
  	"story_title" varchar DEFAULT '¿Quiénes Somos?',
  	"story_content" jsonb NOT NULL,
  	"story_image_id" integer,
  	"mission_title" varchar DEFAULT 'Nuestra Misión',
  	"mission_description" varchar,
  	"mission_icon" "enum_about_page_mission_icon" DEFAULT 'heart',
  	"vision_title" varchar DEFAULT 'Nuestra Visión',
  	"vision_description" varchar,
  	"vision_icon" "enum_about_page_vision_icon" DEFAULT 'eye',
  	"cta_title" varchar DEFAULT '¿Listo para unirte?',
  	"cta_description" varchar DEFAULT 'Explora nuestra colección de jerseys premium',
  	"cta_button_text" varchar DEFAULT 'Ver Productos',
  	"cta_button_link" varchar DEFAULT '/productos',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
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
  
  ALTER TABLE "about_page_values" ADD CONSTRAINT "about_page_values_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_team" ADD CONSTRAINT "about_page_team_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "about_page_team" ADD CONSTRAINT "about_page_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_stats" ADD CONSTRAINT "about_page_stats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page_gallery" ADD CONSTRAINT "about_page_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "about_page_gallery" ADD CONSTRAINT "about_page_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_page" ADD CONSTRAINT "about_page_hero_background_image_id_media_id_fk" FOREIGN KEY ("hero_background_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "about_page" ADD CONSTRAINT "about_page_story_image_id_media_id_fk" FOREIGN KEY ("story_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "restauracion_page_transformation_gallery" ADD CONSTRAINT "restauracion_page_transformation_gallery_before_image_id_media_id_fk" FOREIGN KEY ("before_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "restauracion_page_transformation_gallery" ADD CONSTRAINT "restauracion_page_transformation_gallery_after_image_id_media_id_fk" FOREIGN KEY ("after_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "restauracion_page_transformation_gallery" ADD CONSTRAINT "restauracion_page_transformation_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."restauracion_page"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "about_page_values_order_idx" ON "about_page_values" USING btree ("_order");
  CREATE INDEX "about_page_values_parent_id_idx" ON "about_page_values" USING btree ("_parent_id");
  CREATE INDEX "about_page_team_order_idx" ON "about_page_team" USING btree ("_order");
  CREATE INDEX "about_page_team_parent_id_idx" ON "about_page_team" USING btree ("_parent_id");
  CREATE INDEX "about_page_team_image_idx" ON "about_page_team" USING btree ("image_id");
  CREATE INDEX "about_page_stats_order_idx" ON "about_page_stats" USING btree ("_order");
  CREATE INDEX "about_page_stats_parent_id_idx" ON "about_page_stats" USING btree ("_parent_id");
  CREATE INDEX "about_page_gallery_order_idx" ON "about_page_gallery" USING btree ("_order");
  CREATE INDEX "about_page_gallery_parent_id_idx" ON "about_page_gallery" USING btree ("_parent_id");
  CREATE INDEX "about_page_gallery_image_idx" ON "about_page_gallery" USING btree ("image_id");
  CREATE INDEX "about_page_hero_hero_background_image_idx" ON "about_page" USING btree ("hero_background_image_id");
  CREATE INDEX "about_page_story_story_image_idx" ON "about_page" USING btree ("story_image_id");
  CREATE INDEX "restauracion_page_transformation_gallery_order_idx" ON "restauracion_page_transformation_gallery" USING btree ("_order");
  CREATE INDEX "restauracion_page_transformation_gallery_parent_id_idx" ON "restauracion_page_transformation_gallery" USING btree ("_parent_id");
  CREATE INDEX "restauracion_page_transformation_gallery_before_image_idx" ON "restauracion_page_transformation_gallery" USING btree ("before_image_id");
  CREATE INDEX "restauracion_page_transformation_gallery_after_image_idx" ON "restauracion_page_transformation_gallery" USING btree ("after_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "site_settings" CASCADE;
  DROP TABLE "about_page_values" CASCADE;
  DROP TABLE "about_page_team" CASCADE;
  DROP TABLE "about_page_stats" CASCADE;
  DROP TABLE "about_page_gallery" CASCADE;
  DROP TABLE "about_page" CASCADE;
  DROP TABLE "restauracion_page_transformation_gallery" CASCADE;
  DROP TABLE "restauracion_page" CASCADE;
  DROP TYPE "public"."enum_about_page_values_icon";
  DROP TYPE "public"."enum_about_page_mission_icon";
  DROP TYPE "public"."enum_about_page_vision_icon";`)
}
