import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "navigation_brand_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"url" varchar NOT NULL,
  	"new_tab" boolean DEFAULT true
  );
  
  CREATE TABLE "navigation_brand_links_locales" (
  	"label" varchar NOT NULL,
  	"note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  ALTER TABLE "navigation_brand_links" ADD CONSTRAINT "navigation_brand_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "navigation_brand_links_locales" ADD CONSTRAINT "navigation_brand_links_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."navigation_brand_links"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "navigation_brand_links_order_idx" ON "navigation_brand_links" USING btree ("_order");
  CREATE INDEX "navigation_brand_links_parent_id_idx" ON "navigation_brand_links" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "navigation_brand_links_locales_locale_parent_id_unique" ON "navigation_brand_links_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "navigation_brand_links_locales_parent_id_idx" ON "navigation_brand_links_locales" USING btree ("_parent_id");`)

  // Tạo sẵn 2 thương hiệu (admin sửa / xoá trong Menu điều hướng → Thương hiệu khác).
  await db.execute(sql`
  INSERT INTO "navigation" ("id") SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM "navigation");

  WITH nav AS (SELECT "id" FROM "navigation" ORDER BY "id" LIMIT 1),
  rows(ord, rid, label, url) AS (VALUES
    (1, 'brandlink_mengoinhung00', 'Mền gối nhung', 'https://mengoinhung.com/'),
    (2, 'brandlink_blackorwhite0', 'Black or White', 'http://blackorwhite.vietazco.com/')
  ),
  ins AS (
    INSERT INTO "navigation_brand_links" ("_order", "_parent_id", "id", "url", "new_tab")
    SELECT r.ord, nav."id", r.rid, r.url, true FROM rows r, nav
    RETURNING "id"
  )
  INSERT INTO "navigation_brand_links_locales" ("label", "_locale", "_parent_id")
  SELECT r.label, l.loc::"_locales", r.rid FROM rows r JOIN ins ON ins."id" = r.rid CROSS JOIN (VALUES ('vi'), ('en')) AS l(loc);`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "navigation_brand_links" CASCADE;
  DROP TABLE "navigation_brand_links_locales" CASCADE;`)
}
