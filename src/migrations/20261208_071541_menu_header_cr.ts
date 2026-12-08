import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Menu header (bug sheet STT 3): tên danh mục tiếng Việt khớp nhãn trong menu "Sản phẩm" (src/data/menu.ts),
// để trang danh mục / breadcrumb / bộ lọc hiển thị cùng tên với menu. Slug giữ nguyên (URL không đổi).
// Chỉ đổi khi admin chưa sửa tên (vẫn là tên cũ).
const RENAMES: [slug: string, from: string, to: string][] = [
  ['ban-goc', 'Bàn góc', 'Bàn bên'],
  ['tu-dau-giuong-tu-hoc-keo', 'Tủ đầu giường – tủ hộc kéo', 'Tủ đầu giường – tủ hộc'],
  ['tranh', 'Tranh', 'Tranh trang trí'],
]

const rename = (slug: string, from: string, to: string) => sql`
  UPDATE categories_locales l SET title = ${to}
  FROM categories c
  WHERE l._parent_id = c.id AND c.slug = ${slug} AND l._locale = 'vi' AND l.title = ${from};`

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const [slug, from, to] of RENAMES) await db.execute(rename(slug, from, to))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const [slug, from, to] of RENAMES) await db.execute(rename(slug, to, from))
}
