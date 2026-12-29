// Chỉ dùng ở server. Dựng menu header từ cấu hình src/data/menu.ts + vài số liệu lúc chạy:
//   - ảnh phòng (CMS: Cấu hình web → "Ảnh loại phòng"),
//   - ẩn danh mục và bộ sưu tập trống,
//   - ảnh "Mới về" mới nhất cho cột ảnh của Bộ sưu tập.
// Lỗi CMS / DB → staticMenu() (không ảnh, chỉ Phong cách trong Bộ sưu tập).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react';
import {
  COLLECTION_MENU,
  PRODUCT_MENU,
  column,
  pick,
  staticMenu,
  type HeaderMenu,
  type MenuColumn,
  type MenuFeature,
} from '@/data/menu';
import { DESIGN_LINES } from '@/data/catalog';
import { getNavigationData, getPayloadClient, getRoomImages, warn, type Locale } from './cms';
import { roomImagesFor } from './roomImages';
import { getCollections, type CollectionSummary } from './catalog/collections';
import { EMPTY_FILTERS } from './catalog/filters';
import type { FooterColumn } from '@/data/site';
import { categoryTreeIds, searchProducts } from './catalog/search';
import { getCategories } from './catalog';
import { getPublishedMembership } from './catalog/membership';

type Doc = Record<string, any>;
const COLLECTION_PREFIX = '/bo-suu-tap/';

/** Số sản phẩm đã xuất bản của từng bộ sưu tập CMS có trong menu (/bo-suu-tap/<slug>). */
async function collectionCounts(payload: any, locale: Locale): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const hrefs = [...COLLECTION_MENU.columns, ...PRODUCT_MENU.columns].flatMap((c) => [...(c.href ? [c.href] : []), ...c.items.map((i) => i.href)]);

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
    links: c.links.filter((l) => !(l.href.startsWith('/danh-muc/') || l.href.startsWith(COLLECTION_PREFIX)) || links.has(l.href)),
  }));
}

/** A parent with direct products remains clickable even when all its children are empty. */
export function visibleProductColumns(columns: MenuColumn[], live: Set<string> | null, counts: Map<string, number>) {
  const showEmpty = new Set(PRODUCT_MENU.columns.filter((c) => c.showEmpty).map((c) => c.key));
  return columns.flatMap((col) => {
    if (showEmpty.has(col.key)) return [col];
    const shown = (href: string) => (href.startsWith(COLLECTION_PREFIX) ? (counts.get(href) ?? 0) > 0 : !live || live.has(href));
    const href = col.href && shown(col.href) ? col.href : undefined;
    const items = col.items.filter((i) => shown(i.href));
    return href || items.length ? [{ ...col, href, items }] : [];
  });
}

/** Bộ sưu tập hiện từ sản phẩm đầu tiên; trang phong cách luôn hiện. */
export function visibleCollectionColumns(counts: Map<string, number>, locale: Locale): MenuColumn[] {
  return COLLECTION_MENU.columns
    .map((c) => {
      const col = column(c, locale);
      const items = col.items.filter(({ href }) => !href.startsWith(COLLECTION_PREFIX) || (counts.get(href) ?? 0) > 0);
      return { ...col, items };
    })
    .filter((c): c is MenuColumn => !!c && c.items.length > 0);
}

/**
 * Mỗi bộ sưu tập admin xuất bản = 1 mục con của menu "Bộ sưu tập" (STT 151).
 * Trừ mục đã có ở cột khác (Theo dịp) và "Dòng thiết kế" đã bỏ khỏi menu (STT 55).
 * Chưa nhập tên tiếng Anh → chưa hiện ở menu tiếng Anh.
 */
export function cmsCollectionColumn(cols: Pick<CollectionSummary, 'slug' | 'title' | 'untranslated'>[] | null, locale: Locale): MenuColumn[] {
  const taken = new Set([
    ...COLLECTION_MENU.columns.flatMap((c) => c.items.map((i) => i.href)),
    ...DESIGN_LINES.map((d) => COLLECTION_PREFIX + d.slug),
  ]);
  const items = (cols ?? []).filter((c) => !c.untranslated).map((c) => ({ label: c.title, href: COLLECTION_PREFIX + c.slug })).filter((i) => !taken.has(i.href));
  return items.length ? [{ key: COLLECTION_MENU.cms.key, title: pick(COLLECTION_MENU.cms.title, locale), items }] : [];
}

type RoomImgs = { img: string; imgCard: string; imgLarge: string };
/** Ảnh phòng do admin đặt (Cấu hình web → "Ảnh loại phòng"), theo đường dẫn phòng. */
async function roomImages(locale: Locale): Promise<Map<string, RoomImgs>> {
  const [{ mega }, doc] = await Promise.all([getNavigationData(locale), getRoomImages(locale)]);
  const out = new Map(mega.map((g) => [g.href.replace(/\/$/, ''), { img: g.img, imgCard: g.imgCard || '', imgLarge: g.imgLarge || '' }]));
  // Khối không nằm trong Menu điều hướng của CMS (Mền gối nhung).
  for (const { href } of staticMenu(locale).rooms.rooms) {
    if (out.has(href)) continue;
    const m = roomImagesFor(doc, href);
    out.set(href, { img: m.thumb?.src || '', imgCard: m.tile?.src || '', imgLarge: m.desktop?.src || '' });
  }
  return out;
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
    link.href === '/san-pham?sort=sale' ? { ...link, href: '/san-pham?sale=1' } : link,
  );
  try {
    const payload = await getPayloadClient();
    const [counts, imgs, feature, live, cols] = await Promise.all([
      collectionCounts(payload, locale), roomImages(locale), newArrivalFeature(locale), liveCategories(locale), getCollections(locale),
    ]);
    return {
      ...base,
      products: { ...base.products, columns: visibleProductColumns(base.products.columns, live, counts) },
      rooms: {
        ...base.rooms,
        rooms: base.rooms.rooms.map((r) => {
          const m = imgs.get(r.href);
          // Admin chưa đặt ảnh → để trống, không thay bằng ảnh khác.
          // Bộ sưu tập đích chưa xuất bản → dẫn về trang Bộ sưu tập thay vì 404.
          const missing = r.href.startsWith(COLLECTION_PREFIX) && !cols?.some((c) => COLLECTION_PREFIX + c.slug === r.href);
          return { ...r, href: missing ? COLLECTION_MENU.all.href : r.href, img: m?.img || null, imgCard: m?.imgCard || null, imgLarge: m?.imgLarge || null };
        }),
      },
      collections: { ...base.collections, columns: [...cmsCollectionColumn(cols, locale), ...visibleCollectionColumns(counts, locale)], feature },
    };
  } catch (err) {
    warn('header menu', err);
    return base;
  }
});
