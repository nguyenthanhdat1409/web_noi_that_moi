import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Danh sách Danh mục trong admin hiện "<Không có Danh mục cha>" mà không thấy tên danh mục:
// tuỳ chọn "Hiển thị cột" đã lưu của tài khoản đang TẮT cột "Tên danh mục".
// Bỏ cấu hình cột đã lưu của danh sách này → quay về cột mặc định (Tên danh mục · Danh mục cha · Thứ tự · Hiện trong menu).
// Giữ nguyên sắp xếp / số dòng mỗi trang đã lưu.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE payload_preferences SET value = value - 'columns'
    WHERE key = 'collection-categories' AND jsonb_typeof(value) = 'object' AND value ? 'columns';`)
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không khôi phục cấu hình cột cũ (cột tên bị ẩn) – không cần.
}
