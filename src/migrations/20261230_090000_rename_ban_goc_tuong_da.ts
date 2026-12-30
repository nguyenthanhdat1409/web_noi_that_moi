import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Đổi tên danh mục khớp menu "Sản phẩm" (src/data/menu.ts): Bàn bên → Bàn góc, Tượng đá để sân vườn → Tượng đá.
// Slug giữ nguyên (URL không đổi). Chỉ đổi khi admin chưa sửa tên (vẫn là tên cũ).
const RENAMES: [slug: string, locale: 'vi' | 'en', from: string, to: string][] = [
  ['ban-ben', 'vi', 'Bàn bên', 'Bàn góc'],
  ['tuong-da-san-vuon', 'vi', 'Tượng đá để sân vườn', 'Tượng đá'],
  ['tuong-da-san-vuon', 'en', 'Stone garden statues', 'Stone statues'],
]

const rename = (slug: string, locale: string, from: string, to: string) => sql`
  UPDATE categories_locales l SET title = ${to}
  FROM categories c
  WHERE l._parent_id = c.id AND c.slug = ${slug} AND l._locale = ${locale}::"_locales" AND l.title = ${from};`

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const [slug, locale, from, to] of RENAMES) await db.execute(rename(slug, locale, from, to))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const [slug, locale, from, to] of RENAMES) await db.execute(rename(slug, locale, to, from))
}
