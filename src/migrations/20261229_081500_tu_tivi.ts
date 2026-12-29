import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Danh mục "Kệ tivi" → "Tủ tivi", chuyển từ nhóm Kệ sang nhóm Tủ (góp ý cửa hàng 29/12/2026). Slug ke-tivi giữ nguyên để link cũ vẫn mở được.
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE categories_locales l SET title = 'Tủ tivi'
    FROM categories c WHERE c.id = l._parent_id AND c.slug = 'ke-tivi' AND l._locale = 'vi';
    UPDATE categories c SET parent_id = g.id, "order" = 2, updated_at = now()
    FROM categories g WHERE c.slug = 'ke-tivi' AND g.slug = 'tu';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE categories_locales l SET title = 'Kệ tivi'
    FROM categories c WHERE c.id = l._parent_id AND c.slug = 'ke-tivi' AND l._locale = 'vi';
    UPDATE categories c SET parent_id = g.id, "order" = 0, updated_at = now()
    FROM categories g WHERE c.slug = 'ke-tivi' AND g.slug = 'ke';`)
}
