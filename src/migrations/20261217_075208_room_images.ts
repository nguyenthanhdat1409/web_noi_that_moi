import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Global "Ảnh loại phòng" (room-images): 5 ảnh Phòng khách / ngủ / ăn / làm việc / thờ, sửa ở Cấu hình web → Ảnh loại phòng.
// Chỉ thêm bảng mới; cột navigation_mega_menu.image_id giữ nguyên (field ẩn trong admin).

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "room_images" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"phong_khach_id" integer,
  	"phong_ngu_id" integer,
  	"phong_an_id" integer,
  	"phong_lam_viec_id" integer,
  	"phong_tho_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_khach_id_media_id_fk" FOREIGN KEY ("phong_khach_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_ngu_id_media_id_fk" FOREIGN KEY ("phong_ngu_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_an_id_media_id_fk" FOREIGN KEY ("phong_an_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_lam_viec_id_media_id_fk" FOREIGN KEY ("phong_lam_viec_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_tho_id_media_id_fk" FOREIGN KEY ("phong_tho_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "room_images_phong_khach_idx" ON "room_images" USING btree ("phong_khach_id");
  CREATE INDEX "room_images_phong_ngu_idx" ON "room_images" USING btree ("phong_ngu_id");
  CREATE INDEX "room_images_phong_an_idx" ON "room_images" USING btree ("phong_an_id");
  CREATE INDEX "room_images_phong_lam_viec_idx" ON "room_images" USING btree ("phong_lam_viec_id");
  CREATE INDEX "room_images_phong_tho_idx" ON "room_images" USING btree ("phong_tho_id");`)

  // Chép ảnh phòng admin đã đặt ở Menu điều hướng → "Phòng: ảnh & danh mục" sang global mới, để web không đổi ảnh.
  const img = (href: string) => sql`(SELECT image_id FROM navigation_mega_menu WHERE href = ${href} AND image_id IS NOT NULL ORDER BY _order LIMIT 1)`
  await db.execute(sql`
  INSERT INTO "room_images" ("phong_khach_id", "phong_ngu_id", "phong_an_id", "phong_lam_viec_id", "phong_tho_id", "updated_at", "created_at")
  VALUES (${img('/phong-khach')}, ${img('/phong-ngu')}, ${img('/phong-an')}, ${img('/phong-lam-viec')}, ${img('/phong-tho')}, now(), now());`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "room_images" CASCADE;`)
}
