import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Sắp xếp "Hàng mới" / "Giảm giá" (bug sheet STT 16): 2 field tính sẵn is_new / on_sale
// (hook productDerived tính lại mỗi lần lưu). Điền sẵn cho sản phẩm hiện có — cùng công thức với computeDerived.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "is_new" boolean;
  ALTER TABLE "products" ADD COLUMN "on_sale" boolean;
  ALTER TABLE "_products_v" ADD COLUMN "version_is_new" boolean;
  ALTER TABLE "_products_v" ADD COLUMN "version_on_sale" boolean;
  CREATE INDEX "products_is_new_idx" ON "products" USING btree ("is_new");
  CREATE INDEX "products_on_sale_idx" ON "products" USING btree ("on_sale");
  CREATE INDEX "_products_v_version_version_is_new_idx" ON "_products_v" USING btree ("version_is_new");
  CREATE INDEX "_products_v_version_version_on_sale_idx" ON "_products_v" USING btree ("version_on_sale");`)

  await db.execute(sql`
  UPDATE "products" p SET
    "is_new" = (p."availability" = 'new'),
    "on_sale" = (COALESCE(p."sale_price", 0) > 0
      OR EXISTS (SELECT 1 FROM "products_variants" v WHERE v."_parent_id" = p."id" AND COALESCE(v."sale_price", 0) > 0));
  UPDATE "_products_v" p SET
    "version_is_new" = (p."version_availability" = 'new'),
    "version_on_sale" = (COALESCE(p."version_sale_price", 0) > 0
      OR EXISTS (SELECT 1 FROM "_products_v_version_variants" v WHERE v."_parent_id" = p."id" AND COALESCE(v."sale_price", 0) > 0));`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "products_is_new_idx";
  DROP INDEX "products_on_sale_idx";
  DROP INDEX "_products_v_version_version_is_new_idx";
  DROP INDEX "_products_v_version_version_on_sale_idx";
  ALTER TABLE "products" DROP COLUMN "is_new";
  ALTER TABLE "products" DROP COLUMN "on_sale";
  ALTER TABLE "_products_v" DROP COLUMN "version_is_new";
  ALTER TABLE "_products_v" DROP COLUMN "version_on_sale";`)
}
