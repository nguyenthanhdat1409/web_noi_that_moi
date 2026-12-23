import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TABLE "order_lookup_limits" (
    "key" text PRIMARY KEY, "hits" integer NOT NULL, "expires_at" timestamptz NOT NULL
  );
  CREATE INDEX "order_lookup_limits_expiry" ON "order_lookup_limits" ("expires_at");

   CREATE TYPE "public"."enum_products_styles" AS ENUM('duong-dai', 'moc-mac', 'toi-gian');
  CREATE TYPE "public"."enum__products_v_version_styles" AS ENUM('duong-dai', 'moc-mac', 'toi-gian');
  CREATE TABLE "products_styles" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "enum_products_styles",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE "_products_v_version_styles" (
    "order" integer NOT NULL,
    "parent_id" integer NOT NULL,
    "value" "enum__products_v_version_styles",
    "id" serial PRIMARY KEY NOT NULL
  );

  CREATE TABLE "reviews_entries" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "author" varchar NOT NULL,
    "source" varchar NOT NULL,
    "approved" boolean DEFAULT false,
    "photo_consent" boolean DEFAULT false,
    "photo_id" integer
  );

  CREATE TABLE "reviews_entries_locales" (
    "quote" varchar NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" varchar NOT NULL
  );

  CREATE TABLE "reviews" (
    "id" serial PRIMARY KEY NOT NULL,
    "updated_at" timestamp(3) with time zone,
    "created_at" timestamp(3) with time zone
  );

  CREATE TABLE "reviews_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "products_id" integer
  );

  CREATE TABLE "site_settings_about_highlights" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL
  );

  CREATE TABLE "site_settings_about_highlights_locales" (
    "heading" varchar NOT NULL,
    "caption" varchar NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" varchar NOT NULL
  );

  CREATE TABLE "site_settings_booking_closures" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "date" varchar NOT NULL
  );

  CREATE TABLE "homepage_questions" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL
  );

  CREATE TABLE "homepage_questions_locales" (
    "q" varchar,
    "a" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" varchar NOT NULL
  );

  CREATE TABLE "_homepage_v_version_questions" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "_uuid" varchar
  );

  CREATE TABLE "_homepage_v_version_questions_locales" (
    "q" varchar,
    "a" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  ALTER TABLE "site_settings" ADD COLUMN "founding_year" numeric;
  ALTER TABLE "site_settings" ADD COLUMN "booking_capacity" numeric DEFAULT 1;
  ALTER TABLE "homepage" ADD COLUMN "showroom_image_id" integer;
  ALTER TABLE "homepage" ADD COLUMN "show_faq" boolean DEFAULT false;
  ALTER TABLE "_homepage_v" ADD COLUMN "version_showroom_image_id" integer;
  ALTER TABLE "_homepage_v" ADD COLUMN "version_show_faq" boolean DEFAULT false;
  ALTER TABLE "room_images" ADD COLUMN "phong_khach_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_khach_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_ngu_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_ngu_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_an_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_an_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_lam_viec_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_lam_viec_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_tho_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_tho_card_id" integer;
  ALTER TABLE "products_styles" ADD CONSTRAINT "products_styles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_styles" ADD CONSTRAINT "_products_v_version_styles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reviews_entries" ADD CONSTRAINT "reviews_entries_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews_entries" ADD CONSTRAINT "reviews_entries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reviews_entries_locales" ADD CONSTRAINT "reviews_entries_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."reviews_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reviews_rels" ADD CONSTRAINT "reviews_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "reviews_rels" ADD CONSTRAINT "reviews_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_about_highlights" ADD CONSTRAINT "site_settings_about_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_about_highlights_locales" ADD CONSTRAINT "site_settings_about_highlights_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings_about_highlights"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_settings_booking_closures" ADD CONSTRAINT "site_settings_booking_closures_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_questions" ADD CONSTRAINT "homepage_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "homepage_questions_locales" ADD CONSTRAINT "homepage_questions_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage_questions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_version_questions" ADD CONSTRAINT "_homepage_v_version_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_homepage_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_version_questions_locales" ADD CONSTRAINT "_homepage_v_version_questions_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_homepage_v_version_questions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "products_styles_order_idx" ON "products_styles" USING btree ("order");
  CREATE INDEX "products_styles_parent_idx" ON "products_styles" USING btree ("parent_id");
  CREATE INDEX "_products_v_version_styles_order_idx" ON "_products_v_version_styles" USING btree ("order");
  CREATE INDEX "_products_v_version_styles_parent_idx" ON "_products_v_version_styles" USING btree ("parent_id");
  CREATE INDEX "reviews_entries_order_idx" ON "reviews_entries" USING btree ("_order");
  CREATE INDEX "reviews_entries_parent_id_idx" ON "reviews_entries" USING btree ("_parent_id");
  CREATE INDEX "reviews_entries_photo_idx" ON "reviews_entries" USING btree ("photo_id");
  CREATE UNIQUE INDEX "reviews_entries_locales_locale_parent_id_unique" ON "reviews_entries_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "reviews_entries_locales_parent_id_idx" ON "reviews_entries_locales" USING btree ("_parent_id");
  CREATE INDEX "reviews_rels_order_idx" ON "reviews_rels" USING btree ("order");
  CREATE INDEX "reviews_rels_parent_idx" ON "reviews_rels" USING btree ("parent_id");
  CREATE INDEX "reviews_rels_path_idx" ON "reviews_rels" USING btree ("path");
  CREATE INDEX "reviews_rels_products_id_idx" ON "reviews_rels" USING btree ("products_id");
  CREATE INDEX "site_settings_about_highlights_order_idx" ON "site_settings_about_highlights" USING btree ("_order");
  CREATE INDEX "site_settings_about_highlights_parent_id_idx" ON "site_settings_about_highlights" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_settings_about_highlights_locales_locale_parent_id_uniq" ON "site_settings_about_highlights_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_settings_about_highlights_locales_parent_id_idx" ON "site_settings_about_highlights_locales" USING btree ("_parent_id");
  CREATE INDEX "site_settings_booking_closures_order_idx" ON "site_settings_booking_closures" USING btree ("_order");
  CREATE INDEX "site_settings_booking_closures_parent_id_idx" ON "site_settings_booking_closures" USING btree ("_parent_id");
  CREATE INDEX "homepage_questions_order_idx" ON "homepage_questions" USING btree ("_order");
  CREATE INDEX "homepage_questions_parent_id_idx" ON "homepage_questions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "homepage_questions_locales_locale_parent_id_unique" ON "homepage_questions_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "homepage_questions_locales_parent_id_idx" ON "homepage_questions_locales" USING btree ("_parent_id");
  CREATE INDEX "_homepage_v_version_questions_order_idx" ON "_homepage_v_version_questions" USING btree ("_order");
  CREATE INDEX "_homepage_v_version_questions_parent_id_idx" ON "_homepage_v_version_questions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_homepage_v_version_questions_locales_locale_parent_id_uniqu" ON "_homepage_v_version_questions_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_homepage_v_version_questions_locales_parent_id_idx" ON "_homepage_v_version_questions_locales" USING btree ("_parent_id");
  ALTER TABLE "homepage" ADD CONSTRAINT "homepage_showroom_image_id_media_id_fk" FOREIGN KEY ("showroom_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_homepage_v" ADD CONSTRAINT "_homepage_v_version_showroom_image_id_media_id_fk" FOREIGN KEY ("version_showroom_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_khach_mobile_id_media_id_fk" FOREIGN KEY ("phong_khach_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_khach_card_id_media_id_fk" FOREIGN KEY ("phong_khach_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_ngu_mobile_id_media_id_fk" FOREIGN KEY ("phong_ngu_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_ngu_card_id_media_id_fk" FOREIGN KEY ("phong_ngu_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_an_mobile_id_media_id_fk" FOREIGN KEY ("phong_an_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_an_card_id_media_id_fk" FOREIGN KEY ("phong_an_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_lam_viec_mobile_id_media_id_fk" FOREIGN KEY ("phong_lam_viec_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_lam_viec_card_id_media_id_fk" FOREIGN KEY ("phong_lam_viec_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_tho_mobile_id_media_id_fk" FOREIGN KEY ("phong_tho_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_tho_card_id_media_id_fk" FOREIGN KEY ("phong_tho_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "homepage_showroom_image_idx" ON "homepage" USING btree ("showroom_image_id");
  CREATE INDEX "_homepage_v_version_version_showroom_image_idx" ON "_homepage_v" USING btree ("version_showroom_image_id");
  CREATE INDEX "room_images_phong_khach_mobile_idx" ON "room_images" USING btree ("phong_khach_mobile_id");
  CREATE INDEX "room_images_phong_khach_card_idx" ON "room_images" USING btree ("phong_khach_card_id");
  CREATE INDEX "room_images_phong_ngu_mobile_idx" ON "room_images" USING btree ("phong_ngu_mobile_id");
  CREATE INDEX "room_images_phong_ngu_card_idx" ON "room_images" USING btree ("phong_ngu_card_id");
  CREATE INDEX "room_images_phong_an_mobile_idx" ON "room_images" USING btree ("phong_an_mobile_id");
  CREATE INDEX "room_images_phong_an_card_idx" ON "room_images" USING btree ("phong_an_card_id");
  CREATE INDEX "room_images_phong_lam_viec_mobile_idx" ON "room_images" USING btree ("phong_lam_viec_mobile_id");
  CREATE INDEX "room_images_phong_lam_viec_card_idx" ON "room_images" USING btree ("phong_lam_viec_card_id");
  CREATE INDEX "room_images_phong_tho_mobile_idx" ON "room_images" USING btree ("phong_tho_mobile_id");
  CREATE INDEX "room_images_phong_tho_card_idx" ON "room_images" USING btree ("phong_tho_card_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE "order_lookup_limits";

   ALTER TABLE "products_styles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_products_v_version_styles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "reviews_entries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "reviews_entries_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "reviews" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "reviews_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_about_highlights" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_about_highlights_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_settings_booking_closures" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "homepage_questions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "homepage_questions_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_homepage_v_version_questions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_homepage_v_version_questions_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "products_styles" CASCADE;
  DROP TABLE "_products_v_version_styles" CASCADE;
  DROP TABLE "reviews_entries" CASCADE;
  DROP TABLE "reviews_entries_locales" CASCADE;
  DROP TABLE "reviews" CASCADE;
  DROP TABLE "reviews_rels" CASCADE;
  DROP TABLE "site_settings_about_highlights" CASCADE;
  DROP TABLE "site_settings_about_highlights_locales" CASCADE;
  DROP TABLE "site_settings_booking_closures" CASCADE;
  DROP TABLE "homepage_questions" CASCADE;
  DROP TABLE "homepage_questions_locales" CASCADE;
  DROP TABLE "_homepage_v_version_questions" CASCADE;
  DROP TABLE "_homepage_v_version_questions_locales" CASCADE;
  ALTER TABLE "homepage" DROP CONSTRAINT "homepage_showroom_image_id_media_id_fk";

  ALTER TABLE "_homepage_v" DROP CONSTRAINT "_homepage_v_version_showroom_image_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_khach_mobile_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_khach_card_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_ngu_mobile_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_ngu_card_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_an_mobile_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_an_card_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_lam_viec_mobile_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_lam_viec_card_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_tho_mobile_id_media_id_fk";

  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_tho_card_id_media_id_fk";

  DROP INDEX "homepage_showroom_image_idx";
  DROP INDEX "_homepage_v_version_version_showroom_image_idx";
  DROP INDEX "room_images_phong_khach_mobile_idx";
  DROP INDEX "room_images_phong_khach_card_idx";
  DROP INDEX "room_images_phong_ngu_mobile_idx";
  DROP INDEX "room_images_phong_ngu_card_idx";
  DROP INDEX "room_images_phong_an_mobile_idx";
  DROP INDEX "room_images_phong_an_card_idx";
  DROP INDEX "room_images_phong_lam_viec_mobile_idx";
  DROP INDEX "room_images_phong_lam_viec_card_idx";
  DROP INDEX "room_images_phong_tho_mobile_idx";
  DROP INDEX "room_images_phong_tho_card_idx";
  ALTER TABLE "site_settings" DROP COLUMN "founding_year";
  ALTER TABLE "site_settings" DROP COLUMN "booking_capacity";
  ALTER TABLE "homepage" DROP COLUMN "showroom_image_id";
  ALTER TABLE "homepage" DROP COLUMN "show_faq";
  ALTER TABLE "_homepage_v" DROP COLUMN "version_showroom_image_id";
  ALTER TABLE "_homepage_v" DROP COLUMN "version_show_faq";
  ALTER TABLE "room_images" DROP COLUMN "phong_khach_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_khach_card_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_ngu_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_ngu_card_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_an_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_an_card_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_lam_viec_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_lam_viec_card_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_tho_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_tho_card_id";
  DROP TYPE "public"."enum_products_styles";
  DROP TYPE "public"."enum__products_v_version_styles";`)
}
