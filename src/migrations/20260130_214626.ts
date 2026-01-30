import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ALTER COLUMN "personalization_type" SET DATA TYPE text;
  DROP TYPE "public"."enum_products_personalization_type";
  CREATE TYPE "public"."enum_products_personalization_type" AS ENUM('standard', 'official');
  ALTER TABLE "products" ALTER COLUMN "personalization_type" SET DATA TYPE "public"."enum_products_personalization_type" USING "personalization_type"::"public"."enum_products_personalization_type";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_products_personalization_type" ADD VALUE 'both';`)
}
