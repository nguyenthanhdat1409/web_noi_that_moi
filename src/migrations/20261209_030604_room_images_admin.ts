import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Ảnh phòng do admin thay (bug sheet STT 18): CMS → Menu điều hướng → "Phòng: ảnh & danh mục" → "Ảnh phòng".
// Menu "Theo phòng", trang chủ và trang phòng đọc ảnh ở đây.
//   - Gỡ 3 ảnh sản phẩm nền trắng đã gán tạm (không phải ảnh chụp phòng) → để trống, admin chèn ảnh thật sau.
//     Chỉ gỡ khi vẫn đúng ảnh cũ (admin chưa đổi).
//   - Phòng khách / Phòng ngủ giữ ảnh chụp không gian thật đang dùng.
//   - Tên "Thờ cúng" → "Phòng thờ" (đồng bộ với menu).
const PLACEHOLDER_IMAGES: [href: string, filename: string][] = [
  ['/phong-an', 'ban852-1.webp'],
  ['/phong-lam-viec', 'desk-1.webp'],
  ['/phong-tho', 'tho753f-1.webp'],
]

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const [href, file] of PLACEHOLDER_IMAGES) {
    await db.execute(sql`
      UPDATE navigation_mega_menu SET image_id = NULL
      WHERE href = ${href} AND image_id IN (SELECT id FROM media WHERE filename = ${file});`)
  }
  await db.execute(sql`
    UPDATE navigation_mega_menu_locales l SET title = CASE l._locale WHEN 'en' THEN 'Altar room' ELSE 'Phòng thờ' END
    FROM navigation_mega_menu m
    WHERE l._parent_id = m.id AND m.href = '/phong-tho' AND l.title IN ('Thờ cúng', 'Altar');`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const [href, file] of PLACEHOLDER_IMAGES) {
    await db.execute(sql`
      UPDATE navigation_mega_menu SET image_id = (SELECT id FROM media WHERE filename = ${file} LIMIT 1)
      WHERE href = ${href} AND image_id IS NULL;`)
  }
  await db.execute(sql`
    UPDATE navigation_mega_menu_locales l SET title = CASE l._locale WHEN 'en' THEN 'Altar' ELSE 'Thờ cúng' END
    FROM navigation_mega_menu m
    WHERE l._parent_id = m.id AND m.href = '/phong-tho' AND l.title IN ('Phòng thờ', 'Altar room');`)
}
