// Chỉ dùng ở server. Tìm kiếm / lọc / sắp xếp sản phẩm bằng truy vấn Payload (SQL có index), không lọc trong bộ nhớ.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react';
import { ROOM_GROUPS, categoryPath, isRoomSlug, roomFilterSlugs, type RoomSlug } from '@/data/catalog';
import { getNavigationData, getPayloadClient, mapProductCard, warn } from '../cms';
import type { Locale } from '../i18n/config';
import type { CardProduct } from '../product';
import { COLOR_VALUES, MATERIAL_VALUES, normalizeQuery, normalizeSearch, sizeGroupOf } from './facets';
import { PAGE_SIZE, buildProductWhere, productSort, type Filters } from './filters';
import { getCategories, type CategoryNode } from './index';
import { groupRoomCategories, type FacetCategory } from './roomFilters';

type Doc = Record<string, any>;

/** Field cần cho thẻ sản phẩm (giữ payload nhỏ). */
export const CARD_SELECT = {
  name: true,
  code: true,
  slug: true,
  material: true,
  availability: true,
  price: true,
  salePrice: true,
  featuredImage: true,
  gallery: true,
  variants: true,
  categories: true,
  collections: true,
  materials: true,
  priceMin: true,
  inStockAny: true,
  lengthCm: true,
  widthCm: true,
  heightCm: true,
} as const;

/** Id của danh mục + toàn bộ danh mục con cháu. */
export function descendantIds(cats: Map<string, CategoryNode>, rootId: string): number[] {
  const out = new Set<string>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of cats.values()) {
      if (c.parentId && out.has(c.parentId) && !out.has(c.id)) {
        out.add(c.id);
        grew = true;
      }
    }
  }
  return [...out].map(Number);
}

/** Đường dẫn (tiếng Việt) của trang danh mục loại: /danh-muc/<slug> (nhóm lẫn mục con). */
export function categoryHref(c: CategoryNode): string {
  return categoryPath(c.slug);
}

/**
 * Danh mục loại thuộc một phòng ("Theo phòng"): lấy từ CMS (Menu điều hướng → Menu "Theo phòng", mục con
 * trỏ tới /danh-muc/<slug>), chưa cấu hình thì theo mặc định trong src/data/catalog.ts.
 */
export async function roomCategorySlugs(room: string, locale: Locale): Promise<string[]> {
  const { mega } = await getNavigationData(locale);
  const group = mega.find((g) => g.href.replace(/\/$/, '') === `/${room}`);
  const fromCms = (group?.items ?? [])
    .map((it) => (typeof it === 'string' ? '' : it.href ?? ''))
    .map((href) => /^\/danh-muc\/([a-z0-9-]+)\/?$/.exec(href)?.[1])
    .filter((x): x is string => !!x);
  if (fromCms.length) return [...new Set(fromCms)];
  return ROOM_GROUPS.find((r) => r.slug === room)?.cats ?? [];
}

/**
 * Phạm vi trang: slug danh mục loại (gồm danh mục con) hoặc slug phòng (hợp các danh mục của phòng).
 * `facetSlugs` = các lựa chọn của bộ lọc "Danh mục" trên trang phòng.
 */
async function scopeOf(scopeSlug: string | undefined, locale: Locale) {
  const cats = await getCategories(locale);
  const bySlug: Record<string, number[]> = {};
  if (cats) for (const c of cats.values()) bySlug[c.slug] = descendantIds(cats, c.id);
  let scopeCategoryIds: number[] | undefined;
  let roomSlugs: string[] | undefined;
  let room: RoomSlug | undefined;
  if (scopeSlug && isRoomSlug(scopeSlug) && !bySlug[scopeSlug]) {
    room = scopeSlug;
    roomSlugs = await roomCategorySlugs(scopeSlug, locale);
    // Trang phòng gồm danh mục của phòng (CMS) + các danh mục trong bộ lọc nhóm của phòng (STT 20, vd. Đèn, Tranh).
    const all = [...new Set([...roomSlugs, ...roomFilterSlugs(scopeSlug)])];
    scopeCategoryIds = [...new Set(all.flatMap((sl) => bySlug[sl] ?? []))];
  } else if (scopeSlug) {
    scopeCategoryIds = bySlug[scopeSlug] ?? [];
  }
  return { cats, categoryIdsBySlug: bySlug, scopeCategoryIds, roomSlugs, room };
}

export type SearchResult = { items: CardProduct[]; total: number; page: number; hasMore: boolean };

/**
 * Danh sách sản phẩm theo bộ lọc. `page` = số trang muốn trả:
 *  - mode "upto": trả trang 1..page gộp (lần tải đầu của link chia sẻ có ?page=3),
 *  - mode "only": chỉ trang `page` (nút "Xem thêm").
 * null khi CMS lỗi.
 */
export async function searchProducts(opts: { filters: Filters; locale: Locale; scope?: string; mode?: 'upto' | 'only'; pageSize?: number }): Promise<SearchResult | null> {
  const { filters, locale, scope, mode = 'upto', pageSize = PAGE_SIZE } = opts;
  try {
    const payload = await getPayloadClient();
    const s = await scopeOf(scope, locale);
    const where = buildProductWhere(filters, { scopeCategoryIds: s.scopeCategoryIds, categoryIdsBySlug: s.categoryIdsBySlug });
    const limit = mode === 'upto' ? pageSize * filters.page : pageSize;
    const page = mode === 'upto' ? 1 : filters.page;
    const res = await payload.find({
      collection: 'products' as any,
      locale,
      fallbackLocale: 'vi',
      depth: 1,
      where,
      sort: productSort(filters.sort),
      limit,
      page,
      overrideAccess: false,
      select: CARD_SELECT,
    } as any);
    const items = (res.docs as Doc[]).map(mapProductCard).filter((x): x is CardProduct => !!x);
    return { items, total: res.totalDocs, page: filters.page, hasMore: filters.page * pageSize < res.totalDocs };
  } catch (err) {
    warn('searchProducts', err);
    return null;
  }
}

/** Thẻ sản phẩm theo danh sách id (yêu thích, đã xem): giữ thứ tự id, bỏ sản phẩm đã xoá / ẩn / ngừng bán. */
export async function getCardsByIds(ids: string[], locale: Locale): Promise<CardProduct[] | null> {
  const clean = [...new Set(ids.filter((x) => /^\d{1,12}$/.test(x)))].slice(0, 60);
  if (!clean.length) return [];
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'products' as any,
      locale,
      fallbackLocale: 'vi',
      depth: 1,
      limit: clean.length,
      pagination: false,
      where: { and: [{ id: { in: clean.map(Number) } }, { _status: { equals: 'published' } }] },
      overrideAccess: false,
      select: CARD_SELECT,
    } as any);
    const byId = new Map((res.docs as Doc[]).map((d) => [String(d.id), d]));
    return clean.map((id) => byId.get(id)).filter(Boolean).map((d) => mapProductCard(d!)).filter((x): x is CardProduct => !!x);
  } catch (err) {
    warn('getCardsByIds', err);
    return null;
  }
}

export type Facets = {
  materials: string[];
  colors: string[];
  sizes: string[];
  price: { min: number; max: number } | null;
  categories: FacetCategory[];
};

/** Giá trị bộ lọc thực sự có trong phạm vi trang (chỉ hiện lựa chọn có sản phẩm) + khoảng giá. */
export const getFacets = cache(async (scope: string | undefined, locale: Locale): Promise<Facets> => {
  const empty: Facets = { materials: [], colors: [], sizes: [], price: null, categories: [] };
  try {
    const payload = await getPayloadClient();
    const s = await scopeOf(scope, locale);
    const res = await payload.find({
      collection: 'products' as any,
      locale,
      depth: 0,
      limit: 2000,
      pagination: false,
      where: buildProductWhere({ q: '', cats: [], materials: [], colors: [], sizes: [], inStock: false, avail: [], sale: false, sort: 'recommended', page: 1 }, { scopeCategoryIds: s.scopeCategoryIds }),
      overrideAccess: false,
      select: { materials: true, colors: true, lengthCm: true, variants: true, priceMin: true, priceMax: true, categories: true },
    } as any);
    const docs = res.docs as Doc[];
    const mats = new Set<string>();
    const cols = new Set<string>();
    const sizes = new Set<string>();
    const catIds = new Set<string>();
    const docCats: Set<string>[] = [];
    let min = Infinity;
    let max = -Infinity;
    for (const d of docs) {
      (d.materials ?? []).forEach((m: string) => mats.add(m));
      (d.colors ?? []).forEach((c: string) => cols.add(c));
      const g = sizeGroupOf(d.lengthCm);
      if (g) sizes.add(g);
      for (const v of d.variants ?? []) {
        if (v.materialType) mats.add(v.materialType);
        if (v.colorFamily) cols.add(v.colorFamily);
        const vg = sizeGroupOf(v.lengthCm);
        if (vg) sizes.add(vg);
      }
      if (typeof d.priceMin === 'number') min = Math.min(min, d.priceMin);
      if (typeof d.priceMax === 'number') max = Math.max(max, d.priceMax);
      const own = new Set<string>((d.categories ?? []).map((c: unknown) => String(typeof c === 'object' && c ? (c as Doc).id : c)));
      own.forEach((id) => catIds.add(id));
      docCats.push(own);
    }
    // Danh mục để lọc (chỉ lựa chọn có sản phẩm): danh mục con trực tiếp của phạm vi; trang phòng → các danh mục
    // của phòng; tất cả sản phẩm → các nhóm loại (Sofa & ghế, Bàn…).
    const cats = s.cats;
    if (s.room && cats) {
      // Trang phòng: nhóm nhỏ, món chính trước, đi kèm sau; ẩn danh mục có dưới 3 sản phẩm (STT 20).
      const titles: Record<string, string> = {};
      const counts: Record<string, number> = {};
      for (const c of cats.values()) {
        titles[c.slug] = c.title;
        const ids = descendantIds(cats, c.id).map(String);
        counts[c.slug] = docCats.filter((own) => ids.some((id) => own.has(id))).length;
      }
      return {
        materials: MATERIAL_VALUES.filter((v) => mats.has(v)),
        colors: COLOR_VALUES.filter((v) => cols.has(v)),
        sizes: ['s', 'm', 'l', 'xl'].filter((v) => sizes.has(v)),
        price: Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null,
        categories: groupRoomCategories(s.room, s.roomSlugs ?? [], titles, counts, locale),
      };
    }
    const scopeNode = scope && cats && !s.roomSlugs ? [...cats.values()].find((c) => c.slug === scope) : undefined;
    const candidates = !cats
      ? []
      : s.roomSlugs
        ? s.roomSlugs.map((sl) => [...cats.values()].find((c) => c.slug === sl)).filter((c): c is CategoryNode => !!c)
        : [...cats.values()].filter((c) => (scopeNode ? c.parentId === scopeNode.id : !c.parentId)).sort((a, b) => a.order - b.order);
    const categories = candidates
      .filter((c) => cats && descendantIds(cats, c.id).some((id) => catIds.has(String(id))))
      .map((c) => ({ slug: c.slug, title: c.title }));
    return {
      materials: MATERIAL_VALUES.filter((v) => mats.has(v)),
      colors: COLOR_VALUES.filter((v) => cols.has(v)),
      sizes: ['s', 'm', 'l', 'xl'].filter((v) => sizes.has(v)),
      price: Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null,
      categories,
    };
  } catch (err) {
    warn('getFacets', err);
    return empty;
  }
});

export type Suggestion = {
  products: { id: string; name: string; code: string; href: string; img: string; price?: string; priceFrom?: boolean }[];
  categories: { title: string; href: string }[];
};

/** Gợi ý tức thì cho ô tìm kiếm trên Header. */
export async function suggest(q: string, locale: Locale): Promise<Suggestion | null> {
  const norm = normalizeQuery(q);
  if (norm.length < 1) return { products: [], categories: [] };
  const [res, cats] = await Promise.all([
    searchProducts({ filters: { q, cats: [], materials: [], colors: [], sizes: [], inStock: false, avail: [], sale: false, sort: 'popular', page: 1 }, locale, pageSize: 6 }),
    getCategories(locale),
  ]);
  if (!res) return null;
  const words = norm.split(' ');
  const categories = cats
    ? [...cats.values()]
        .filter((c) => {
          const t = ` ${normalizeSearch(`${c.title} ${c.slug.replace(/-/g, ' ')}`)}`;
          return words.every((w) => t.includes(` ${w}`));
        })
        .slice(0, 4)
        .map((c) => ({ title: c.title, href: categoryHref(c) }))
    : [];
  return {
    products: res.items.map((p) => ({ id: p.id, name: p.name, code: p.code, href: p.href, img: p.img, ...(p.price ? { price: p.price } : {}), ...(p.priceFrom ? { priceFrom: true } : {}) })),
    categories,
  };
}
