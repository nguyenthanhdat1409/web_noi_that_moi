import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import { fixShopFactsDeep } from '../lib/content/shopFacts'

// Migration DỮ LIỆU (không đổi schema) cho bug sheet:
//   #1 bỏ mục "Không gian" (/khong-gian) khỏi menu chính trong CMS (nếu admin đã nhập menu);
//   #2 năm thành lập 2016 → 2005; #3 địa chỉ cũ → "67 Xuân Thuỷ, Phường An Khánh, TP.HCM"
//      (mọi chuỗi chữ của Trang chủ, Chân trang, Thông tin showroom – cả tiếng Việt lẫn tiếng Anh);
//   #5 khối "Sản phẩm nổi bật" lên ngay sau slide banner (hero) trên Trang chủ.
type Doc = Record<string, unknown> & { layout?: Array<Record<string, unknown>>; mainNav?: Array<Record<string, unknown>> }
const LOCALES = ['vi', 'en'] as const
const STRIP = ['id', 'createdAt', 'updatedAt', 'globalType', '_status'] as const

const clean = (doc: Doc) => {
  const out: Doc = { ...doc }
  for (const k of STRIP) delete out[k]
  return out
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const slug of ['homepage', 'footer', 'site-settings', 'navigation'] as const) {
    for (const locale of LOCALES) {
      const doc = (await payload.findGlobal({ slug, locale, fallbackLocale: false as never, depth: 0, overrideAccess: true, req })) as unknown as Doc
      if (!doc) continue
      let data = clean(doc)
      let changed = 0

      if (slug !== 'navigation') {
        const fixed = fixShopFactsDeep(data)
        data = fixed.value as Doc
        changed += fixed.changed
      }
      // #5: chỉ cần làm một lần (thứ tự khối dùng chung mọi ngôn ngữ).
      if (slug === 'homepage' && locale === 'vi' && Array.isArray(data.layout)) {
        const i = data.layout.findIndex((b) => b.blockType === 'featuredProducts')
        const hero = data.layout.findIndex((b) => b.blockType === 'hero')
        if (i > hero + 1 && hero >= 0) {
          const [fp] = data.layout.splice(i, 1)
          data.layout.splice(hero + 1, 0, fp)
          changed++
        }
      }
      // #1
      if (slug === 'navigation' && Array.isArray(data.mainNav)) {
        const before = data.mainNav.length
        data.mainNav = data.mainNav.filter((n) => !String(n.href ?? '').replace(/\/$/, '').endsWith('/khong-gian'))
        changed += before - data.mainNav.length
      }

      if (!changed) continue
      await payload.updateGlobal({ slug, locale, data: data as never, depth: 0, overrideAccess: true, req, context: { skipEmails: true } })
      payload.logger.info(`[bug-sheet] ${slug} (${locale}): ${changed} thay đổi`)
    }
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // Chỉ sửa nội dung; không khôi phục chữ cũ.
  payload.logger.info('[bug-sheet] down: không có gì để hoàn tác')
}
