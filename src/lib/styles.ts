// Chỉ dùng ở server. Ghép khối "Phong cách" của trang chủ (CMS) với nội dung chi tiết trong src/data/styles.ts.
import { HIDDEN_STYLES } from '@/data/catalog';
import { STYLES_DEFAULT, type StyleItem, type StylesData } from '@/data/home';
import { STYLE_DETAILS, styleSlug, type StyleDetail } from '@/data/styles';
import { localizeStyleDetail } from '@/data/styles.en';
import { getHomeSections } from './cms';
import type { Locale } from './i18n/config';

export type StyleView = StyleItem & { slug: string; detail: StyleDetail };

/** Slug từ href "/phong-cach/<slug>" của CMS, nếu không thì từ tên. */
const slugOf = (it: StyleItem) => {
  const m = it.href.match(/^\/phong-cach\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : styleSlug(it.name);
};

/** Phong cách admin thêm trong CMS nhưng chưa có nội dung chi tiết → nội dung tối thiểu từ mô tả ngắn. */
const genericDetail = (it: StyleItem, slug: string): StyleDetail => ({
  slug,
  name: it.name,
  headline: it.name,
  intro: it.desc,
  story: [],
  traits: [],
  palette: [],
  materials: [],
  tips: [],
  gallery: it.img ? [{ src: it.img, alt: it.alt }] : [],
  codes: [],
  keywords: [],
});

export async function getStyles(locale: Locale = 'vi'): Promise<{ head: StylesData; items: StyleView[] }> {
  const sections = await getHomeSections({ locale });
  const block = sections.find((s) => s.type === 'styles');
  const head = block?.type === 'styles' ? block.data : STYLES_DEFAULT;
  const items = head.items.map((it) => {
    const slug = slugOf(it);
    const base = STYLE_DETAILS.find((d) => d.slug === slug || styleSlug(d.name) === styleSlug(it.name));
    const detail = base ? (locale === 'en' ? localizeStyleDetail(base) : base) : genericDetail(it, slug);
    // CMS chưa dịch tên (vẫn là tên tiếng Việt) → dùng tên từ bản dịch nội dung chi tiết.
    const name = locale === 'en' && base && it.name === base.name ? detail.name : it.name;
    // Ảnh/alt/mô tả từ CMS; trống → ô trống (không lấy ảnh khác thay).
    return {
      ...it,
      name,
      img: it.img || '',
      alt: it.alt || it.name,
      href: `/phong-cach/${detail.slug}`,
      slug: detail.slug,
      detail,
    };
  });
  // Phong cách đã bỏ (HIDDEN_STYLES) không hiện ở đâu, kể cả khi CMS còn mục đó.
  return { head, items: items.filter((s) => !HIDDEN_STYLES.has(s.slug)) };
}

export async function getStyle(slug: string, locale: Locale = 'vi') {
  const { items } = await getStyles(locale);
  const idx = items.findIndex((s) => s.slug === slug);
  if (idx < 0) return null;
  return { style: items[idx], others: items.filter((_, i) => i !== idx) };
}
