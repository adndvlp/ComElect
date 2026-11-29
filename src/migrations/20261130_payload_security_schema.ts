import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs) {
  await db.execute(sql`
    ALTER TABLE users ADD COLUMN reset_password_requested_at timestamptz(3);
    ALTER TABLE media ADD COLUMN _objectkey varchar;
  `);
}

export async function down({ db }: MigrateDownArgs) {
  await db.execute(sql`
    ALTER TABLE media DROP COLUMN _objectkey;
    ALTER TABLE users DROP COLUMN reset_password_requested_at;
  `);
}
