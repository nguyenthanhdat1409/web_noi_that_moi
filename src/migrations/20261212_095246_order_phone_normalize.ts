import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Chuẩn hoá số điện thoại khách trong đơn hàng cũ về dạng lưu chuẩn (0902317767), giống lead / lịch hẹn.
// Đơn tạo trong admin trước đây lưu nguyên "0902 317 767", "0902.317.767", "+84902317767" → tìm theo SĐT
// trong danh sách và tự giao lại người phụ trách cũ (src/payload/hooks/autoAssign.ts) không khớp.
// Cùng quy tắc với normalizePhone (src/lib/phone.ts). Chỉ dữ liệu, không đổi cấu trúc bảng.
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "orders" SET "customer_phone" = regexp_replace("customer_phone", '[[:space:].()-]', '', 'g')
      WHERE "customer_phone" ~ '[[:space:].()-]';
    UPDATE "orders" SET "customer_phone" = '0' || substr("customer_phone", 4)
      WHERE "customer_phone" LIKE '+84%';
    UPDATE "orders" SET "customer_phone" = '0' || substr("customer_phone", 3)
      WHERE "customer_phone" ~ '^84[0-9]{9}$';`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Không khôi phục được định dạng cũ (và không cần).
}
