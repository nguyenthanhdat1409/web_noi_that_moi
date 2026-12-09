import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "best_seller" boolean DEFAULT false;
  ALTER TABLE "_products_v" ADD COLUMN "version_best_seller" boolean DEFAULT false;
  CREATE INDEX "products_best_seller_idx" ON "products" USING btree ("best_seller");
  CREATE INDEX "_products_v_version_version_best_seller_idx" ON "_products_v" USING btree ("version_best_seller");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "products_best_seller_idx";
  DROP INDEX "_products_v_version_version_best_seller_idx";
  ALTER TABLE "products" DROP COLUMN "best_seller";
  ALTER TABLE "_products_v" DROP COLUMN "version_best_seller";`)
}
