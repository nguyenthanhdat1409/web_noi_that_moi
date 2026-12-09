// Chỉ dùng ở server. Dựng menu header từ cấu hình src/data/menu.ts + vài số liệu lúc chạy:
//   - ảnh thẻ "Theo phòng" (Media theo tên file),
//   - ẩn mục Bộ sưu tập có < MENU_MIN_PRODUCTS sản phẩm; nhóm "Dòng thiết kế" ẩn khi < DESIGN_LINES_MIN dòng,
//   - ảnh "Mới về" mới nhất cho cột ảnh của Bộ sưu tập.
// Lỗi CMS / DB → staticMenu() (không ảnh, chỉ Phong cách trong Bộ sưu tập).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react';
import {
  COLLECTION_MENU,
  DESIGN_LINES_MIN,
  MENU_MIN_PRODUCTS,
  ROOM_MENU,
  STATUS_LINKS,
  column,
  pick,
  staticMenu,
  statusHref,
  type HeaderMenu,
  type MenuColumn,
  type MenuFeature,
} from '@/data/menu';
import { getPayloadClient, mediaUrl, warn, type Locale } from './cms';
import { EMPTY_FILTERS, buildProductWhere } from './catalog/filters';
import { searchProducts } from './catalog/search';

type Doc = Record<string, any>;
const idOf = (v: unknown): string | null => (v == null ? null : typeof v === 'object' ? ((v as Doc).id != null ? String((v as Doc).id) : null) : String(v));
const COLLECTION_PREFIX = '/bo-suu-tap/';

/** Số sản phẩm đã xuất bản của từng link trong nhóm Bộ sưu tập (link /san-pham?… = bộ lọc; /bo-suu-tap/<slug> = bộ sưu tập CMS). */
async function collectionCounts(payload: any, locale: Locale): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const hrefs = COLLECTION_MENU.columns.flatMap((c) => c.items.map((i) => i.href));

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
    const res = await payload.find({
      collection: 'product-collections',
      locale,
      fallbackLocale: 'vi',
      depth: 0,
      limit: 100,
      pagination: false,
      overrideAccess: false,
      where: { and: [{ slug: { in: slugs } }, { _status: { equals: 'published' } }] },
      select: { slug: true, products: true },
    });
    const docs = res.docs as Doc[];
    const ids = [...new Set(docs.flatMap((d) => (Array.isArray(d.products) ? d.products : []).map(idOf).filter((x: string | null): x is string => !!x)))];
    const live = new Set<string>();
    if (ids.length) {
      const pr = await payload.find({
        collection: 'products',
        depth: 0,
        limit: ids.length,
        pagination: false,
        overrideAccess: false,
        where: { and: [{ id: { in: ids.map(Number) } }, { _status: { equals: 'published' } }] },
        select: { id: true },
      });
      for (const p of pr.docs as Doc[]) live.add(String(p.id));
    }
    for (const d of docs) {
      const n = (Array.isArray(d.products) ? d.products : []).map(idOf).filter((x: string | null) => x && live.has(x)).length;
      counts.set(`${COLLECTION_PREFIX}${d.slug}`, n);
    }
  }
  return counts;
}

/**
 * Cột Bộ sưu tập sau khi ẩn: mục dẫn tới danh sách sản phẩm (/san-pham?…, /bo-suu-tap/…) cần ≥ MENU_MIN_PRODUCTS;
 * trang Phong cách luôn hiện. Nhóm cờ hidden (Dòng thiết kế) chỉ hiện khi còn ≥ DESIGN_LINES_MIN mục. Nhóm rỗng → bỏ.
 */
export function visibleCollectionColumns(counts: Map<string, number>, locale: Locale): MenuColumn[] {
  const counted = (href: string) => href.startsWith('/san-pham') || href.startsWith(COLLECTION_PREFIX);
  return COLLECTION_MENU.columns
    .map((c) => {
      const col = column(c, locale);
      const items = col.items.filter((i) => !counted(i.href) || (counts.get(i.href) ?? 0) >= MENU_MIN_PRODUCTS);
      if (c.hidden && items.length < DESIGN_LINES_MIN) return null;
      return { ...col, items };
    })
    .filter((c): c is MenuColumn => !!c && c.items.length > 0);
}

type RoomImgs = { img: string; imgCard: string; imgLarge: string };
async function roomImages(payload: any): Promise<Map<string, RoomImgs>> {
  const files = ROOM_MENU.rooms.map((r) => r.img).filter((f): f is string => !!f);
  const out = new Map<string, RoomImgs>();
  if (!files.length) return out;
  const res = await payload.find({ collection: 'media', depth: 0, limit: files.length, pagination: false, where: { filename: { in: files } } });
  for (const m of res.docs as Doc[]) out.set(String(m.filename), { img: mediaUrl(m, 'thumbnail'), imgCard: mediaUrl(m, 'card'), imgLarge: mediaUrl(m, 'large') });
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
    const payload = await getPayloadClient();
    const [counts, imgs, feature] = await Promise.all([collectionCounts(payload, locale), roomImages(payload), newArrivalFeature(locale)]);
    return {
      ...base,
      rooms: {
        ...base.rooms,
        rooms: base.rooms.rooms.map((r, i) => {
          const file = ROOM_MENU.rooms[i].img;
          const m = file ? imgs.get(file) : undefined;
          // Không tìm thấy file trong Media → để trống, không thay bằng ảnh khác.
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
