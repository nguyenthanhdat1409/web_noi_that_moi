import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Menu "Bộ sưu tập" đổi tên thành "Thương hiệu" (góp ý cửa hàng 29/12/2026), vẫn quản lý ở admin → Bộ sưu tập.
//   - Tạo 2 mục: Mền gối nhung, Black or White (bỏ qua nếu đã có cùng đường dẫn). Admin bổ sung ảnh, nội dung, sản phẩm sau.
//   - Đương đại, Mộc mạc, Tối giản là phong cách, không phải thương hiệu → chuyển về bản nháp, không xoá.
// Database trống (chưa có sản phẩm) → không làm gì.
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
const BRANDS = [
  { slug: 'men-goi-nhung', vi: 'Mền gối nhung', en: 'Velvet bedding', url: 'https://mengoinhung.com/' },
  { slug: 'black-or-white', vi: 'Black or White', en: 'Black or White', url: 'http://blackorwhite.vietazco.com/' },
]
const STYLES = ['duong-dai', 'moc-mac', 'toi-gian']

const websiteLink = (label: string, url: string) => {
  const text = (value: string) => ({ type: 'text', text: value, format: 0, mode: 'normal', style: '', detail: 0, version: 1 })
  return {
    root: {
      type: 'root', format: '' as const, indent: 0, version: 1, direction: 'ltr' as const,
      children: [{
        type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: 0,
        children: [
          text(`${label}: `),
          { type: 'link', format: '', indent: 0, version: 3, direction: 'ltr', fields: { linkType: 'custom', url, newTab: true }, children: [text(new URL(url).host)] },
        ],
      }],
    },
  }
}

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  const { rows: products } = await db.execute(sql`SELECT id FROM products LIMIT 1;`)
  if (!products.length) return
  const options = { req, overrideAccess: true, depth: 0, context: { skipAudit: true, skipEmails: true } }

  for (const { slug, vi, en, url } of BRANDS) {
    const { rows } = await db.execute(sql`SELECT id FROM product_collections WHERE slug = ${slug};`)
    if (rows.length) continue
    const doc = await payload.create({
      collection: 'product-collections', locale: 'vi', ...options,
      data: { title: vi, slug, description: websiteLink('Website thương hiệu', url), _status: 'published' },
    })
    await payload.update({
      collection: 'product-collections', id: doc.id, locale: 'en', ...options,
      data: { title: en, description: websiteLink('Brand website', url), _status: 'published' },
    })
  }

  for (const slug of STYLES) {
    const { rows } = await db.execute(sql`
      SELECT id FROM product_collections WHERE slug = ${slug} AND _status = 'published' AND deleted_at IS NULL;`)
    if (rows.length) await payload.update({ collection: 'product-collections', id: Number(rows[0].id), ...options, data: { _status: 'draft' } })
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // Admin có thể đã sửa các mục này → không tự hoàn tác.
  payload.logger.warn('20261229_120000_brand_collections: down() is a no-op')
}
