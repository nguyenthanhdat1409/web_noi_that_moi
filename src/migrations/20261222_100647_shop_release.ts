import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_rooms" AS ENUM('phong-khach', 'phong-an', 'phong-ngu', 'phong-lam-viec', 'phong-tho');
  CREATE TYPE "public"."enum_products_price_type" AS ENUM('fixed', 'range', 'contact');
  CREATE TYPE "public"."enum__products_v_version_rooms" AS ENUM('phong-khach', 'phong-an', 'phong-ngu', 'phong-lam-viec', 'phong-tho');
  CREATE TYPE "public"."enum__products_v_version_price_type" AS ENUM('fixed', 'range', 'contact');
  ALTER TYPE "public"."enum_email_logs_status" ADD VALUE 'mock' BEFORE 'sent';
  CREATE TABLE "products_rooms" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "enum_products_rooms",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE "_products_v_version_rooms" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "enum__products_v_version_rooms",
    "id" serial PRIMARY KEY NOT NULL
  );

  ALTER TABLE "product_imports" ALTER COLUMN "publish_mode" SET DEFAULT 'draft';
  ALTER TABLE "product_imports" ALTER COLUMN "dry_run" SET DEFAULT true;
  ALTER TABLE "products" ADD COLUMN "price_type" "enum_products_price_type";
  ALTER TABLE "products" ADD COLUMN "price_from" numeric;
  ALTER TABLE "products" ADD COLUMN "price_to" numeric;
  ALTER TABLE "products" ADD COLUMN "primary_category_id" integer;
  ALTER TABLE "_products_v" ADD COLUMN "version_price_type" "enum__products_v_version_price_type";
  ALTER TABLE "_products_v" ADD COLUMN "version_price_from" numeric;
  ALTER TABLE "_products_v" ADD COLUMN "version_price_to" numeric;
  ALTER TABLE "_products_v" ADD COLUMN "version_primary_category_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "bank_transfer_approved" boolean DEFAULT false;
  ALTER TABLE "products_rooms" ADD CONSTRAINT "products_rooms_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_rooms" ADD CONSTRAINT "_products_v_version_rooms_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "products_rooms_order_idx" ON "products_rooms" USING btree ("order");
  CREATE INDEX "products_rooms_parent_idx" ON "products_rooms" USING btree ("parent_id");
  CREATE INDEX "_products_v_version_rooms_order_idx" ON "_products_v_version_rooms" USING btree ("order");
  CREATE INDEX "_products_v_version_rooms_parent_idx" ON "_products_v_version_rooms" USING btree ("parent_id");
  ALTER TABLE "products" ADD CONSTRAINT "products_primary_category_id_categories_id_fk" FOREIGN KEY ("primary_category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_products_v" ADD CONSTRAINT "_products_v_version_primary_category_id_categories_id_fk" FOREIGN KEY ("version_primary_category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  UPDATE products SET price_type = (CASE WHEN price_max > price_min THEN 'range' WHEN price_min > 0 OR price > 0 THEN 'fixed' ELSE 'contact' END)::enum_products_price_type WHERE price_type IS NULL;
  UPDATE _products_v SET version_price_type = (CASE WHEN version_price_max > version_price_min THEN 'range' WHEN version_price_min > 0 OR version_price > 0 THEN 'fixed' ELSE 'contact' END)::enum__products_v_version_price_type WHERE latest IS TRUE AND version_price_type IS NULL;

  -- Chỉ tách số đo giường khi cả mã, cỡ và thông số công bố vẫn khớp.
  UPDATE products_variants v
  SET length_cm = 205, width_cm = m.width, height_cm = m.height
  FROM products p, (VALUES
    ('C485', 'C485-16', '1m6 x 2m', 165, 95),
    ('C485', 'C485-18', '1m8 x 2m', 185, 95),
    ('C836', 'C836-16', '1m6 x 2m', 165, 105),
    ('C836', 'C836-18', '1m8 x 2m', 185, 105)
  ) AS m(product, variant, size, width, height)
  WHERE p.deleted_at IS NULL AND p.id = v._parent_id AND p.code = m.product AND v.code = m.variant
    AND v.length_cm IS NULL AND v.width_cm IS NULL AND v.height_cm IS NULL
    AND EXISTS (SELECT 1 FROM products_variants_locales l WHERE l._parent_id = v.id AND l._locale = 'vi' AND l.size = m.size)
    AND EXISTS (SELECT 1 FROM products_specs s JOIN products_specs_locales l ON l._parent_id = s.id
      WHERE s._parent_id = p.id AND l._locale = 'vi' AND l.label = 'Kích thước'
        AND l.value = 'D205 x R165/185 x C' || m.height || ' cm');

  -- Chỉ tách số đo giường khi cả mã, cỡ và thông số công bố vẫn khớp.
  UPDATE _products_v_version_variants v
  SET length_cm = 205, width_cm = m.width, height_cm = m.height
  FROM _products_v p, (VALUES
    ('C485', 'C485-16', '1m6 x 2m', 165, 95),
    ('C485', 'C485-18', '1m8 x 2m', 185, 95),
    ('C836', 'C836-16', '1m6 x 2m', 165, 105),
    ('C836', 'C836-18', '1m8 x 2m', 185, 105)
  ) AS m(product, variant, size, width, height)
  WHERE p.latest IS TRUE AND p.version_deleted_at IS NULL AND p.id = v._parent_id AND p.version_code = m.product AND v.code = m.variant
    AND v.length_cm IS NULL AND v.width_cm IS NULL AND v.height_cm IS NULL
    AND EXISTS (SELECT 1 FROM _products_v_version_variants_locales l WHERE l._parent_id = v.id AND l._locale = 'vi' AND l.size = m.size)
    AND EXISTS (SELECT 1 FROM _products_v_version_specs s JOIN _products_v_version_specs_locales l ON l._parent_id = s.id
      WHERE s._parent_id = p.id AND l._locale = 'vi' AND l.label = 'Kích thước'
        AND l.value = 'D205 x R165/185 x C' || m.height || ' cm');
  CREATE INDEX "products_price_type_idx" ON "products" USING btree ("price_type");
  CREATE INDEX "products_primary_category_idx" ON "products" USING btree ("primary_category_id");
  CREATE INDEX "_products_v_version_version_price_type_idx" ON "_products_v" USING btree ("version_price_type");
  CREATE INDEX "_products_v_version_version_primary_category_idx" ON "_products_v" USING btree ("version_primary_category_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products_rooms" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_products_v_version_rooms" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "products_rooms" CASCADE;
  DROP TABLE "_products_v_version_rooms" CASCADE;
  ALTER TABLE "products" DROP CONSTRAINT "products_primary_category_id_categories_id_fk";

  ALTER TABLE "_products_v" DROP CONSTRAINT "_products_v_version_primary_category_id_categories_id_fk";

  UPDATE "email_logs" SET "status"='skipped' WHERE "status"='mock';
  ALTER TABLE "email_logs" ALTER COLUMN "status" SET DATA TYPE text;
  ALTER TABLE "email_logs" ALTER COLUMN "status" SET DEFAULT 'queued'::text;
  DROP TYPE "public"."enum_email_logs_status";
  CREATE TYPE "public"."enum_email_logs_status" AS ENUM('queued', 'sent', 'delivery_delayed', 'delivered', 'opened', 'clicked', 'bounced', 'complained', 'failed', 'skipped');
  ALTER TABLE "email_logs" ALTER COLUMN "status" SET DEFAULT 'queued'::"public"."enum_email_logs_status";
  ALTER TABLE "email_logs" ALTER COLUMN "status" SET DATA TYPE "public"."enum_email_logs_status" USING "status"::"public"."enum_email_logs_status";
  DROP INDEX "products_price_type_idx";
  DROP INDEX "products_primary_category_idx";
  DROP INDEX "_products_v_version_version_price_type_idx";
  DROP INDEX "_products_v_version_version_primary_category_idx";
  ALTER TABLE "product_imports" ALTER COLUMN "publish_mode" SET DEFAULT 'published';
  ALTER TABLE "product_imports" ALTER COLUMN "dry_run" SET DEFAULT false;
  ALTER TABLE "products" DROP COLUMN "price_type";
  ALTER TABLE "products" DROP COLUMN "price_from";
  ALTER TABLE "products" DROP COLUMN "price_to";
  ALTER TABLE "products" DROP COLUMN "primary_category_id";
  ALTER TABLE "_products_v" DROP COLUMN "version_price_type";
  ALTER TABLE "_products_v" DROP COLUMN "version_price_from";
  ALTER TABLE "_products_v" DROP COLUMN "version_price_to";
  ALTER TABLE "_products_v" DROP COLUMN "version_primary_category_id";
  ALTER TABLE "site_settings" DROP COLUMN "bank_transfer_approved";
  DROP TYPE "public"."enum_products_rooms";
  DROP TYPE "public"."enum_products_price_type";
  DROP TYPE "public"."enum__products_v_version_rooms";
  DROP TYPE "public"."enum__products_v_version_price_type";`)
}
