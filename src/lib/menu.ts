// Chỉ dùng ở server. Dựng menu header từ cấu hình src/data/menu.ts + vài số liệu lúc chạy:
//   - ảnh phòng (CMS: Cấu hình web → "Ảnh loại phòng"),
//   - ẩn danh mục và bộ sưu tập trống,
//   - ảnh "Mới về" mới nhất cho cột ảnh của Bộ sưu tập.
// Lỗi CMS / DB → staticMenu() (không ảnh, menu Bộ sưu tập chỉ còn link "Tất cả bộ sưu tập").
import { cache } from 'react';
import {
  COLLECTION_MENU,
  PRODUCT_MENU,
  pick,
  staticMenu,
  type HeaderMenu,
  type MenuColumn,
  type MenuFeature,
} from '@/data/menu';
import { getNavigationData, getRoomImages, warn, type Locale } from './cms';
import { roomImagesFor } from './roomImages';
import { getCollections, type CollectionSummary } from './catalog/collections';
import { EMPTY_FILTERS } from './catalog/filters';
import type { FooterColumn } from '@/data/site';
import { categoryTreeIds, searchProducts } from './catalog/search';
import { getCategories } from './catalog';
import { getPublishedMembership } from './catalog/membership';

const COLLECTION_PREFIX = '/thuong-hieu/';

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
    links: c.links.filter((l) => !l.href.startsWith('/danh-muc/') || links.has(l.href)),
  }));
}

/** A parent with direct products remains clickable even when all its children are empty. */
export function visibleProductColumns(columns: MenuColumn[], live: Set<string> | null) {
  const showEmpty = new Set(PRODUCT_MENU.columns.filter((c) => c.showEmpty).map((c) => c.key));
  // Mục con luôn hiện (vd. Sofa 2–3 chỗ) → tiêu đề nhóm của nó cũng luôn bấm được.
  const pinned = new Set(PRODUCT_MENU.columns.flatMap((c) => c.items.some((i) => i.showEmpty) ? [c.href, ...c.items.filter((i) => i.showEmpty).map((i) => i.href)] : []));
  return columns.flatMap((col) => {
    if (showEmpty.has(col.key)) return [col];
    const shown = (href: string) => !live || live.has(href) || pinned.has(href);
    const href = col.href && shown(col.href) ? col.href : undefined;
    const items = col.items.filter((i) => shown(i.href));
    return href || items.length ? [{ ...col, href, items }] : [];
  });
}

/**
 * Mỗi bộ sưu tập admin đăng = 1 mục con của menu "Bộ sưu tập" (STT 151), không có ngoại lệ.
 * Chưa nhập tên tiếng Anh → chưa hiện ở menu tiếng Anh.
 */
export function cmsCollectionColumn(cols: Pick<CollectionSummary, 'slug' | 'title' | 'untranslated'>[] | null, locale: Locale): MenuColumn[] {
  const items = (cols ?? []).filter((c) => !c.untranslated).map((c) => ({ label: c.title, href: COLLECTION_PREFIX + c.slug }));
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
  try {
    const [imgs, feature, live, cols] = await Promise.all([
      roomImages(locale), newArrivalFeature(locale), liveCategories(locale), getCollections(locale),
    ]);
    return {
      ...base,
      products: { ...base.products, columns: visibleProductColumns(base.products.columns, live) },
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
      collections: { ...base.collections, columns: cmsCollectionColumn(cols, locale), feature },
    };
  } catch (err) {
    warn('header menu', err);
    return base;
  }
});
