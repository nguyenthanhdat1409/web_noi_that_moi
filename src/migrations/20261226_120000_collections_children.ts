import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Bug sheet STT 143: trang /bo-suu-tap do admin chọn + bộ sưu tập con.
// - product_collections.show_on_index: "Hiện ở trang Bộ sưu tập".
// - children (hasMany product-collections) lưu ở bảng _rels (cột product_collections_id).
// Chỉ THÊM cột / index / khoá ngoại (không xoá dữ liệu); chạy lại được (IF NOT EXISTS).
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "product_collections" ADD COLUMN IF NOT EXISTS "show_on_index" boolean DEFAULT false;
  ALTER TABLE "_product_collections_v" ADD COLUMN IF NOT EXISTS "version_show_on_index" boolean DEFAULT false;
  ALTER TABLE "product_collections_rels" ADD COLUMN IF NOT EXISTS "product_collections_id" integer;
  ALTER TABLE "_product_collections_v_rels" ADD COLUMN IF NOT EXISTS "product_collections_id" integer;
  DO $$ BEGIN
    ALTER TABLE "product_collections_rels" ADD CONSTRAINT "product_collections_rels_product_collections_fk" FOREIGN KEY ("product_collections_id") REFERENCES "public"."product_collections"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;
  DO $$ BEGIN
    ALTER TABLE "_product_collections_v_rels" ADD CONSTRAINT "_product_collections_v_rels_product_collections_fk" FOREIGN KEY ("product_collections_id") REFERENCES "public"."product_collections"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END $$;
  CREATE INDEX IF NOT EXISTS "product_collections_rels_product_collections_id_idx" ON "product_collections_rels" USING btree ("product_collections_id");
  CREATE INDEX IF NOT EXISTS "_product_collections_v_rels_product_collections_id_idx" ON "_product_collections_v_rels" USING btree ("product_collections_id");
`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "product_collections_rels" DROP CONSTRAINT IF EXISTS "product_collections_rels_product_collections_fk";
  ALTER TABLE "_product_collections_v_rels" DROP CONSTRAINT IF EXISTS "_product_collections_v_rels_product_collections_fk";
  DROP INDEX IF EXISTS "product_collections_rels_product_collections_id_idx";
  DROP INDEX IF EXISTS "_product_collections_v_rels_product_collections_id_idx";
  DELETE FROM "product_collections_rels" WHERE "path" = 'children';
  DELETE FROM "_product_collections_v_rels" WHERE "path" = 'version.children';
  ALTER TABLE "product_collections_rels" DROP COLUMN IF EXISTS "product_collections_id";
  ALTER TABLE "_product_collections_v_rels" DROP COLUMN IF EXISTS "product_collections_id";
  ALTER TABLE "product_collections" DROP COLUMN IF EXISTS "show_on_index";
  ALTER TABLE "_product_collections_v" DROP COLUMN IF EXISTS "version_show_on_index";`)
}
