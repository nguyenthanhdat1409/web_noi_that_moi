import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Ba trang "Phong cách" viết cứng trong code (/phong-cach/…) → bộ sưu tập trong admin, sửa / ẩn / xoá được như mọi bộ khác.
// Tiêu đề + nội dung VI/EN lấy từ trang cũ, ảnh lấy từ khối "Phong cách" của Trang chủ (CMS), sản phẩm theo đúng quy tắc trang cũ:
// sản phẩm đã chọn phong cách thì theo lựa chọn đó, chưa chọn thì theo danh sách mã.
// Bỏ qua bộ đã có cùng đường dẫn. Database trống (chưa có sản phẩm) → không tạo gì.
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
type Copy = { title: string; kicker: string; text: [string, string] }
const STYLES: { slug: string; codes: string[]; vi: Copy; en: Copy }[] = [
  {
    slug: 'duong-dai',
    codes: ['C836', 'C780B', 'C445', 'C462', 'C852', 'C806', 'C851', 'C905'],
    vi: { title: 'Đương đại', kicker: 'Ít đường nét. Nhiều cá tính.', text: [
      'Khối hình rõ ràng, bề mặt sạch, phối gỗ tối cùng đá, vải bọc và tranh trừu tượng – hiện đại nhưng không lạnh.',
      'Để ánh sáng lướt trên mặt gỗ và làm nổi đường vân. Một mảng màu đậm giữa những gam trung tính là đủ để căn phòng có nét riêng.'] },
    en: { title: 'Contemporary', kicker: 'Fewer lines. More character.', text: [
      'Clear forms and clean surfaces, pairing dark wood with stone, upholstery and abstract art: modern, but never cold.',
      'Let light fall across the wood to bring out the grain. A single bold colour against a neutral palette gives the room its own character.'] },
  },
  {
    slug: 'moc-mac',
    codes: ['C816', 'C780', 'C855', 'C808', 'C440', 'C780B', 'C905', 'C042'],
    vi: { title: 'Mộc mạc', kicker: 'Nắng sớm, gỗ mộc, chân trần.', text: [
      'Gỗ sáng màu để lộ vân, mây tre đan, vải thô và nhiều ánh nắng – ngôi nhà như vừa về quê nghỉ cuối tuần.',
      'Nắng qua cửa sổ, thớ gỗ dưới tay và lớp vải mềm mang lại cảm giác thư thả. Hãy để màu gỗ tự nhiên làm nền cho căn phòng.'] },
    en: { title: 'Rustic', kicker: 'Morning sun, natural wood, bare feet.', text: [
      'Light wood with visible grain, rattan, rough-woven fabric and plenty of sunlight: a home that feels like a weekend in the countryside.',
      'Sunlight through the window, the grain beneath your fingertips and the softness of fabric give the room a relaxed feel. Let natural wood set the tone.'] },
  },
  {
    slug: 'toi-gian',
    codes: ['C485', 'C806', 'C851', 'C852', 'C780', 'C808', 'C440', 'C462'],
    vi: { title: 'Tối giản', kicker: 'Ít món hơn, sống nhiều hơn', text: [
      'Mỗi món đồ đều có lý do để ở đó: tỉ lệ chuẩn, bề mặt phẳng, khoảng trống được tính toán như một phần của thiết kế.',
      'Chọn những món bạn dùng mỗi ngày, vừa vặn với căn phòng. Khoảng trống quanh mỗi món giúp bạn đi lại thoải mái và nhìn rõ vẻ đẹp của vân gỗ.'] },
    en: { title: 'Minimalist', kicker: 'Fewer things, more living', text: [
      'Every piece has a reason to be there: true proportions, flat surfaces and empty space planned as part of the design.',
      'Choose pieces you use every day in proportions that suit the room. Space around each piece leaves room to move and lets the wood grain stand out.'] },
  },
]

const richText = (paragraphs: string[]) => ({
  root: {
    type: 'root', format: '' as const, indent: 0, version: 1, direction: 'ltr' as const,
    children: paragraphs.map((text) => ({
      type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: 0,
      children: [{ type: 'text', text, format: 0, mode: 'normal', style: '', detail: 0, version: 1 }],
    })),
  },
})

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  const { rows: products } = await db.execute(sql`
    SELECT p.id, upper(trim(p.code)) AS code, array_remove(array_agg(s.value::text), NULL) AS styles
    FROM products p LEFT JOIN products_styles s ON s.parent_id = p.id
    WHERE p._status = 'published' AND p.deleted_at IS NULL GROUP BY p.id ORDER BY p.sort_order, p.id;`)
  if (!products.length) return

  const { rows: images } = await db.execute(sql`
    SELECT href, image_id FROM homepage_blocks_styles_items WHERE image_id IS NOT NULL;`)
  const options = { req, overrideAccess: true, depth: 0, context: { skipAudit: true, skipEmails: true } }

  for (const { slug, codes, vi, en } of STYLES) {
    const { rows: existing } = await db.execute(sql`SELECT id FROM product_collections WHERE slug = ${slug};`)
    if (existing.length) continue
    const rank = (code: unknown) => (codes.includes(String(code)) ? codes.indexOf(String(code)) : codes.length)
    const members = products
      .filter((p) => (Array.isArray(p.styles) && p.styles.length ? p.styles.includes(slug) : codes.includes(String(p.code))))
      .sort((a, b) => rank(a.code) - rank(b.code))
      .map((p) => Number(p.id))
    const image = images.find((i) => i.href === `/phong-cach/${slug}`)?.image_id
    const doc = await payload.create({
      collection: 'product-collections', locale: 'vi', ...options,
      data: {
        title: vi.title, slug, kicker: vi.kicker, description: richText(vi.text), products: members,
        ...(image ? { coverImage: Number(image) } : {}), _status: 'published',
      },
    })
    await payload.update({
      collection: 'product-collections', id: doc.id, locale: 'en', ...options,
      data: { title: en.title, kicker: en.kicker, description: richText(en.text), _status: 'published' },
    })
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // Admin có thể đã sửa các bộ sưu tập này → không tự xoá.
  payload.logger.warn('20261229_110000_style_collections: down() is a no-op')
}
