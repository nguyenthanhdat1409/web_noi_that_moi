import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "shipping_zones" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "province" varchar NOT NULL,
    "district" varchar NOT NULL,
    "fee" numeric,
    "free_from" numeric
  );

  CREATE TABLE "shipping" (
    "id" serial PRIMARY KEY NOT NULL,
    "use_default_policy" boolean DEFAULT true,
    "updated_at" timestamp(3) with time zone,
    "created_at" timestamp(3) with time zone
  );

  ALTER TABLE "site_settings" ADD COLUMN "warranty_months" numeric;
  ALTER TABLE "shipping_zones" ADD CONSTRAINT "shipping_zones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."shipping"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "shipping_zones_order_idx" ON "shipping_zones" USING btree ("_order");
  CREATE INDEX "shipping_zones_parent_id_idx" ON "shipping_zones" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "shipping_zones" CASCADE;
  DROP TABLE "shipping" CASCADE;
  ALTER TABLE "site_settings" DROP COLUMN "warranty_months";`)
}
