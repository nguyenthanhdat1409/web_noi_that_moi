// Sitemap hai ngôn ngữ: mỗi URL tiếng Việt kèm bản /en (hreflang vi / en / x-default).
// Sản phẩm, bài viết và danh mục con lấy từ CMS (chỉ bản đã xuất bản). CMS lỗi → vẫn trả các trang tĩnh.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { MetadataRoute } from 'next';
import { ABOUT_MENU } from '@/data/menu';
import { getPublishedMembership } from '@/lib/catalog/membership';
import { SITE } from '@/data/site';
import { HIDDEN_STYLES } from '@/data/catalog';
import { STYLE_DETAILS } from '@/data/styles';
import { getPayloadClient, warn } from '@/lib/cms';
import { getCategories } from '@/lib/catalog';
import { categoryHref } from '@/lib/catalog/search';
import { localizePath } from '@/lib/i18n/routing';

export const revalidate = 3600;

const BASE = SITE.url;
type Freq = NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;
type Entry = { path: string; freq: Freq; priority: number; lastModified?: Date };

const STATIC: Entry[] = [
  { path: '/', freq: 'weekly', priority: 1 },
  { path: '/san-pham', freq: 'weekly', priority: 0.9 },
  { path: '/phong-khach', freq: 'weekly', priority: 0.85 },
  { path: '/phong-ngu', freq: 'weekly', priority: 0.85 },
  { path: '/phong-an', freq: 'weekly', priority: 0.85 },
  { path: '/phong-lam-viec', freq: 'weekly', priority: 0.8 },
  { path: '/phong-tho', freq: 'weekly', priority: 0.8 },
  { path: '/bo-suu-tap', freq: 'weekly', priority: 0.75 },
  ...STYLE_DETAILS.filter((d) => !HIDDEN_STYLES.has(d.slug)).map((d) => ({ path: `/phong-cach/${d.slug}`, freq: 'monthly' as const, priority: 0.7 })),
  { path: '/cam-hung', freq: 'weekly', priority: 0.7 },
  { path: '/ve-chung-toi', freq: 'monthly', priority: 0.65 },
  { path: '/lien-he', freq: 'monthly', priority: 0.65 },
  ...ABOUT_MENU.columns
    .filter((column) => !column.hidden)
    .flatMap((column) => column.items)
    .filter((item) => !item.hidden && item.href.startsWith('/chinh-sach/'))
    .map(({ href }) => ({ path: href, freq: 'yearly' as const, priority: 0.4 })),
];

const abs = (path: string) => (path === '/' ? BASE : `${BASE}${path}`);
const date = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v) : undefined);

async function cmsEntries(): Promise<Entry[]> {
  try {
    const payload = await getPayloadClient();
    const published = { _status: { equals: 'published' } };
    const [products, posts, cats, { collectionIds }, cols] = await Promise.all([
      payload.find({ collection: 'products' as any, where: published, depth: 0, limit: 5000, pagination: false, overrideAccess: false, select: { slug: true, updatedAt: true } } as any),
      payload.find({ collection: 'posts' as any, where: published, depth: 0, limit: 2000, pagination: false, overrideAccess: false, select: { slug: true, updatedAt: true } } as any),
      getCategories('vi'),
      getPublishedMembership('vi'),
      payload.find({ collection: 'product-collections' as any, where: published, depth: 0, limit: 500, pagination: false, overrideAccess: false, select: { products: true, slug: true, updatedAt: true } } as any),
    ]);
    const out: Entry[] = [];
    for (const p of products.docs as any[]) if (p.slug) out.push({ path: `/san-pham/${p.slug}`, freq: 'weekly', priority: 0.7, lastModified: date(p.updatedAt) });
    for (const p of posts.docs as any[]) if (p.slug) out.push({ path: `/cam-hung/${p.slug}`, freq: 'monthly', priority: 0.6, lastModified: date(p.updatedAt) });
    for (const c of cols.docs as any[]) if (c.slug && collectionIds(c).length) out.push({ path: `/bo-suu-tap/${c.slug}`, freq: 'weekly', priority: 0.7, lastModified: date(c.updatedAt) });
    if (cats) {
      // Mỗi danh mục loại có trang riêng: /danh-muc/ban (nhóm), /danh-muc/ban-an (mục con).
      for (const c of cats.values()) out.push({ path: categoryHref(c), freq: 'weekly', priority: c.parentId ? 0.75 : 0.8 });
    }
    return out;
  } catch (err) {
    warn('sitemap', err);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const seen = new Set<string>();
  const entries = [...STATIC, ...(await cmsEntries())].filter((e) => !seen.has(e.path) && seen.add(e.path));
  return entries.flatMap((e) => {
    const vi = abs(localizePath(e.path, 'vi'));
    const en = abs(localizePath(e.path, 'en'));
    const alternates = { languages: { vi, en, 'x-default': vi } };
    const base = { lastModified: e.lastModified ?? now, changeFrequency: e.freq, alternates };
    return [
      { url: vi, priority: e.priority, ...base },
      { url: en, priority: Math.round(e.priority * 0.9 * 100) / 100, ...base },
    ];
  });
}
