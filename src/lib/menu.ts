// Chỉ dùng ở server. Dựng menu header từ cấu hình src/data/menu.ts + vài số liệu lúc chạy:
//   - ảnh phòng (CMS: Cấu hình web → "Ảnh loại phòng"),
//   - ẩn danh mục và bộ sưu tập trống,
//   - ảnh "Mới về" mới nhất cho cột ảnh của Bộ sưu tập.
// Lỗi CMS / DB → staticMenu() (không ảnh, chỉ Phong cách trong Bộ sưu tập).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react';
import {
  COLLECTION_MENU,
  MENU_MIN_PRODUCTS,
  PRODUCT_MENU,
  STATUS_LINKS,
  column,
  pick,
  staticMenu,
  statusHref,
  type HeaderMenu,
  type MenuColumn,
  type MenuFeature,
} from '@/data/menu';
import { getNavigationData, getPayloadClient, warn, type Locale } from './cms';
import { EMPTY_FILTERS, buildProductWhere } from './catalog/filters';
import type { FooterColumn } from '@/data/site';
import { categoryTreeIds, searchProducts } from './catalog/search';
import { getCategories } from './catalog';
import { getPublishedMembership } from './catalog/membership';

type Doc = Record<string, any>;
const COLLECTION_PREFIX = '/bo-suu-tap/';

/** Số sản phẩm đã xuất bản của từng link trong nhóm Bộ sưu tập (link /san-pham?… = bộ lọc; /bo-suu-tap/<slug> = bộ sưu tập CMS). */
async function collectionCounts(payload: any, locale: Locale): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const hrefs = [...COLLECTION_MENU.columns, ...PRODUCT_MENU.columns].flatMap((c) => c.items.map((i) => i.href));

  // Tình trạng hàng: đếm theo đúng bộ lọc trang /san-pham.
  await Promise.all(
    STATUS_LINKS.map(async (s) => {
      const r = await payload.count({ collection: 'products', overrideAccess: false, where: buildProductWhere({ ...EMPTY_FILTERS, avail: s.query.avail ? [s.query.avail] : [], sale: !!s.query.sale }) });
      counts.set(statusHref(s.query), Number(r.totalDocs) || 0);
    }),
  );

  // Bộ sưu tập CMS: chỉ đếm sản phẩm đã xuất bản.
  const slugs = hrefs.filter((h) => h.startsWith(COLLECTION_PREFIX)).map((h) => h.slice(COLLECTION_PREFIX.length));
  if (slugs.length) {
    const [membership, res] = await Promise.all([getPublishedMembership(locale), payload.find({
      collection: 'product-collections',
      locale,
      fallbackLocale: 'vi',
      depth: 0,
      limit: 100,
      pagination: false,
      overrideAccess: false,
      where: { and: [{ slug: { in: slugs } }, { _status: { equals: 'published' } }] },
      select: { slug: true, products: true },
    })]);
    for (const d of res.docs as Doc[]) {
      counts.set(`${COLLECTION_PREFIX}${d.slug}`, membership.collectionIds(d).length);
    }
  }
  return counts;
}

async function liveCategories(locale: Locale) {
  const [cats, membership] = await Promise.all([getCategories(locale), getPublishedMembership(locale)]);
  if (!cats) return null;
  const visible = new Set<string>();
  for (const [slug, ids] of Object.entries(categoryTreeIds(cats))) {
    if (ids.some((id) => membership.categories.has(String(id)))) visible.add(`/danh-muc/${slug}`);
  }
  return visible;
}

export function filterFooterColumns(columns: FooterColumn[], menu: HeaderMenu): FooterColumn[] {
  const links = new Set(menu.products.columns.flatMap((c) => [c.href, ...c.items.map((i) => i.href)]));
  return columns.map((c) => ({
    ...c,
    links: c.links.filter((l) => (!l.href.startsWith('/danh-muc/') && l.href !== '/phong-tho') || links.has(l.href)),
  }));
}

/** A parent with direct products remains clickable even when all its children are empty. */
export function visibleProductColumns(columns: MenuColumn[], live: Set<string> | null, counts: Map<string, number>) {
  return columns.flatMap((col) => {
    const href = !live || (col.href && live.has(col.href)) ? col.href : undefined;
    const items = col.items.filter((i) => i.href.startsWith(COLLECTION_PREFIX)
      ? (counts.get(i.href) ?? 0) > 0
      : !live || live.has(i.href));
    if (col.key === 'decor' && items.length) return [{ ...col, items }];
    return href || items.length ? [{ ...col, href, items }] : [];
  });
}

/** Bộ sưu tập hiện từ sản phẩm đầu tiên. Các nhóm tình trạng hàng giữ ngưỡng cũ. */
export function visibleCollectionColumns(counts: Map<string, number>, locale: Locale): MenuColumn[] {
  return COLLECTION_MENU.columns
    .map((c) => {
      const col = column(c, locale);
      const items = col.items.filter(({ href }) => {
        const min = href.startsWith(COLLECTION_PREFIX) ? 1 : href.startsWith('/san-pham') ? MENU_MIN_PRODUCTS : 0;
        return (counts.get(href) ?? 0) >= min;
      });
      return { ...col, items };
    })
    .filter((c): c is MenuColumn => !!c && c.items.length > 0);
}

type RoomImgs = { img: string; imgCard: string; imgLarge: string };
/** Ảnh phòng do admin đặt (Cấu hình web → "Ảnh loại phòng"), theo đường dẫn phòng. */
async function roomImages(locale: Locale): Promise<Map<string, RoomImgs>> {
  const { mega } = await getNavigationData(locale);
  return new Map(mega.map((g) => [g.href.replace(/\/$/, ''), { img: g.img, imgCard: g.imgCard || '', imgLarge: g.imgLarge || '' }]));
}

async function newArrivalFeature(locale: Locale): Promise<MenuFeature> {
  const res = await searchProducts({ filters: { ...EMPTY_FILTERS, avail: ['new'], sort: 'newest' }, locale, pageSize: 1 });
  const p = res?.items[0];
  if (!p?.img) return null;
  return { kicker: pick(COLLECTION_MENU.feature.kicker, locale), title: p.name, href: p.href, img: p.img };
}

export const getHeaderMenu = cache(async (locale: Locale = 'vi'): Promise<HeaderMenu> => {
  const base = staticMenu(locale);
  base.products.shortcuts = base.products.shortcuts.map((link) =>
    link.href === '/san-pham?sort=sale' ? { ...link, href: statusHref({ sale: true }) } : link,
  );
  try {
    const payload = await getPayloadClient();
    const [counts, imgs, feature, live] = await Promise.all([
      collectionCounts(payload, locale), roomImages(locale), newArrivalFeature(locale), liveCategories(locale),
    ]);
    return {
      ...base,
      products: { ...base.products, columns: visibleProductColumns(base.products.columns, live, counts) },
      rooms: {
        ...base.rooms,
        rooms: base.rooms.rooms.map((r) => {
          const m = imgs.get(r.href);
          // Admin chưa đặt ảnh → để trống, không thay bằng ảnh khác.
          return { ...r, img: m?.img || null, imgCard: m?.imgCard || null, imgLarge: m?.imgLarge || null };
        }),
      },
      collections: { ...base.collections, columns: visibleCollectionColumns(counts, locale), feature },
    };
  } catch (err) {
    warn('header menu', err);
    return base;
  }
});
