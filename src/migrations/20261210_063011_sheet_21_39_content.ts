import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Dữ liệu CMS cho bug sheet STT 36, 38, 39.
//
// STT 38 – Ảnh sản phẩm lẫn ảnh banner / ảnh phòng → để trống ("ảnh nào chưa có để trống"), admin chèn ảnh thật sau.
//   Gỡ khỏi ảnh đại diện, ảnh SEO, thư viện ảnh (bản chính + bản nháp mới nhất):
//   - banner-1.jpg, banner-3.jpg, banner-4.jpg (ảnh banner / người mẫu) và ảnh phòng khách 1796197770866_….jpg
//     (cũng là ô "Phòng khách" và slide hero) khỏi MỌI sản phẩm;
//   - desk-1.webp (ảnh bàn làm việc) khỏi mọi sản phẩm trừ C806 Bàn làm việc chân thanh mảnh;
//   - tu815-1.webp (ảnh tủ gỗ tay nắm đồng tròn) khỏi mọi sản phẩm trừ C815C Tủ gỗ 3 cánh tay nắm đồng.
//   - Sản phẩm không có ảnh riêng mà thư viện ảnh chỉ là ảnh của SẢN PHẨM KHÁC (OTHER_PRODUCT_IMAGES) → gỡ.
//   Ảnh vẫn còn trong Thư viện media (không xoá file).
// STT 36 – Nút hero "Khám phá bộ sưu tập" trỏ #bo-suu-tap (không có mục nào có id này) → /bo-suu-tap.
// STT 39 – Danh mục "Bàn bên": slug ban-goc → ban-ben (link cũ /danh-muc/ban-goc chuyển hướng 301 trong code).

const BANNERS = sql`(SELECT id FROM media WHERE filename IN ('banner-1.jpg', 'banner-3.jpg', 'banner-4.jpg')
  OR filename LIKE '1796197770866\\_%')`

/** Mã sản phẩm → ảnh của sản phẩm khác đang nằm trong thư viện ảnh của nó (tên file mang mã sản phẩm kia). */
const OTHER_PRODUCT_IMAGES: [code: string, filename: string][] = [
  ['C445', 'cafe440-1.webp'], // Bộ 2 bàn cafe mặt đá ← ảnh Bàn cafe vuông C440
  ['C478', 'den42-1.webp'], // Bàn console chân tiện ← ảnh Đèn gốm C042
  ['C788', 'c780-1.webp'], // Tủ đầu giường sọc ← ảnh Giường thấp phản nan C780
  ['C818', 'c836b-1.webp'], // Tủ áo 4 cánh ← ảnh Giường đầu vuông C836
  ['C851', 'ban852-1.webp'], // Bàn ăn tròn chân xéo ← ảnh Bàn ăn chân xéo C852
  ['C855', 'ban852-1.webp'], // Ghế ăn tựa cong ← ảnh Bàn ăn chân xéo C852
  ['C862', 'ban852-1.webp'], // Tủ chén cánh kính ← ảnh Bàn ăn chân xéo C852
]

/** Điều kiện "ảnh không thuộc sản phẩm này" theo id ảnh + mã sản phẩm. */
const wrong = (img: ReturnType<typeof sql>, code: ReturnType<typeof sql>) => sql`(
  ${img} IN ${BANNERS}
  OR (${img} IN (SELECT id FROM media WHERE filename = 'desk-1.webp') AND ${code} IS DISTINCT FROM 'C806')
  OR (${img} IN (SELECT id FROM media WHERE filename = 'tu815-1.webp') AND ${code} IS DISTINCT FROM 'C815C'))`

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // ---- STT 38: ảnh sản phẩm ----
  await db.execute(sql`UPDATE products p SET featured_image_id = NULL WHERE ${wrong(sql`p.featured_image_id`, sql`p.code`)};`)
  await db.execute(sql`UPDATE products p SET seo_image_id = NULL WHERE ${wrong(sql`p.seo_image_id`, sql`p.code`)};`)
  await db.execute(sql`
    DELETE FROM products_rels r USING products p
    WHERE r.parent_id = p.id AND r.path = 'gallery' AND ${wrong(sql`r.media_id`, sql`p.code`)};`)

  await db.execute(sql`
    UPDATE _products_v v SET version_featured_image_id = NULL
    WHERE v.latest = true AND ${wrong(sql`v.version_featured_image_id`, sql`v.version_code`)};`)
  await db.execute(sql`
    UPDATE _products_v v SET version_seo_image_id = NULL
    WHERE v.latest = true AND ${wrong(sql`v.version_seo_image_id`, sql`v.version_code`)};`)
  await db.execute(sql`
    DELETE FROM _products_v_rels r USING _products_v v
    WHERE r.parent_id = v.id AND v.latest = true AND r.path = 'version.gallery' AND ${wrong(sql`r.media_id`, sql`v.version_code`)};`)

  for (const [code, file] of OTHER_PRODUCT_IMAGES) {
    const img = sql`(SELECT id FROM media WHERE filename = ${file})`
    await db.execute(sql`
      DELETE FROM products_rels r USING products p
      WHERE r.parent_id = p.id AND p.code = ${code} AND r.path = 'gallery' AND r.media_id IN ${img};`)
    await db.execute(sql`UPDATE products SET featured_image_id = NULL WHERE code = ${code} AND featured_image_id IN ${img};`)
    await db.execute(sql`
      DELETE FROM _products_v_rels r USING _products_v v
      WHERE r.parent_id = v.id AND v.latest = true AND v.version_code = ${code} AND r.path = 'version.gallery' AND r.media_id IN ${img};`)
    await db.execute(sql`
      UPDATE _products_v SET version_featured_image_id = NULL
      WHERE latest = true AND version_code = ${code} AND version_featured_image_id IN ${img};`)
  }

  // ---- STT 36: nút hero ----
  await db.execute(sql`UPDATE homepage_blocks_hero_buttons SET href = '/bo-suu-tap' WHERE href = '#bo-suu-tap';`)
  await db.execute(sql`UPDATE _homepage_v_blocks_hero_buttons SET href = '/bo-suu-tap' WHERE href = '#bo-suu-tap';`)

  // ---- STT 39: slug "Bàn bên" ----
  await db.execute(sql`
    UPDATE categories SET slug = 'ban-ben'
    WHERE slug = 'ban-goc' AND NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'ban-ben');`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Ảnh sản phẩm đã gỡ (STT 38): không tự gắn lại – đó là ảnh sai sản phẩm.
  await db.execute(sql`UPDATE homepage_blocks_hero_buttons SET href = '#bo-suu-tap' WHERE href = '/bo-suu-tap';`)
  await db.execute(sql`UPDATE _homepage_v_blocks_hero_buttons SET href = '#bo-suu-tap' WHERE href = '/bo-suu-tap';`)
  await db.execute(sql`UPDATE categories SET slug = 'ban-goc' WHERE slug = 'ban-ben';`)
}
