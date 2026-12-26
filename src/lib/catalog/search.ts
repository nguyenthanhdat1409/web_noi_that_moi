// Chỉ dùng ở server. Tìm kiếm / lọc / sắp xếp sản phẩm bằng truy vấn Payload (SQL có index), không lọc trong bộ nhớ.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPublishedMembership } from './membership';
import { rankedIds, priorities } from './roomOrder';
import { cache } from 'react';
import { categoryPath, isRoomSlug, type RoomSlug } from '@/data/catalog';
import { getNavigationData, getPayloadClient, warn } from '../cms';
import type { Locale } from '../i18n/config';
import type { CardProduct } from '../product';
import { COLOR_VALUES, MATERIAL_VALUES, normalizeQuery, normalizeSearch, sizeGroupOf } from './facets';
import { EMPTY_FILTERS, PAGE_SIZE, buildProductWhere, legacyCategoryIds, productSort, type Filters } from './filters';
import { catalogCard } from './card';
import { getCategories, type CategoryNode } from './index';
import { groupRoomCategories, legacyRoomCategories, menuCategorySlugs, type FacetCategory } from './roomFilters';

type Doc = Record<string, any>;

/** Field cần cho thẻ sản phẩm (giữ payload nhỏ). */
export const CARD_SELECT = {
  name: true,
  shortDescription: true,
  code: true,
  slug: true,
  material: true,
  availability: true,
  price: true,
  salePrice: true, priceType: true, priceFrom: true, priceTo: true, stock: true,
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
  return menuCategorySlugs(room, mega);
}

export function categoryTreeIds(cats: Map<string, CategoryNode> | null) {
  const bySlug: Record<string, number[]> = Object.create(null);
  if (cats) for (const c of cats.values()) bySlug[c.slug] = descendantIds(cats, c.id);
  return bySlug;
}

/** Trang phòng không giới hạn danh mục của sản phẩm đã chọn phòng. */
const paintedCabinets = cache(async (locale: Locale) => {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: 'product-collections', locale, depth: 0, overrideAccess: false, limit: 1,
    where: { and: [{ slug: { equals: 'tu-son-mau' } }, { _status: { equals: 'published' } }] },
    select: { products: true },
  });
  if (!res.docs[0]) return [];
  return (await getPublishedMembership(locale)).collectionIds(res.docs[0]).map(Number);
});

async function scopeOf(scopeSlug: string | undefined, locale: Locale, rooms: RoomSlug[] = []) {
  const cats = await getCategories(locale);
  const categoryIdsBySlug = categoryTreeIds(cats);
  const room = isRoomSlug(scopeSlug) ? scopeSlug : undefined;
  const scopeCategoryIds = scopeSlug && !room ? categoryIdsBySlug[scopeSlug] ?? [] : undefined;
  const mega = room || rooms.length ? (await getNavigationData(locale)).mega : undefined;
  const roomCategoryIds = mega && legacyRoomCategories(mega, categoryIdsBySlug);
  const roomSlugs = room && mega ? menuCategorySlugs(room, mega) : undefined;
  const decorIds = priorities['phong-tho'].flatMap(slug => categoryIdsBySlug[slug] ?? []);
  const cabinetIds = room === 'phong-tho' || rooms.includes('phong-tho') ? await paintedCabinets(locale) : [];
  return { cabinetIds, decorIds, cats, categoryIdsBySlug, scopeCategoryIds, roomSlugs, room, roomCategoryIds };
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
    const s = await scopeOf(scope, locale, filters.rooms);
    // Payload Postgres dùng chung bảng nối cho các điều kiện categories. Nếu một sản phẩm
    // có thể khớp phòng và bộ lọc qua hai danh mục khác nhau, tách riêng ID hàng cũ trước khi phân trang.
    const legacyCatIds = legacyCategoryIds(filters, s);
    const selected = filters.cats.length ? filters.cats.flatMap((slug) => s.categoryIdsBySlug[slug] ?? []) : s.scopeCategoryIds;
    let legacyRoomProductIds: (string | number)[] | undefined;
    if (legacyCatIds.length && selected?.some((id) => !legacyCatIds.includes(id))) {
      const legacy = await payload.find({
        collection: 'products', locale, overrideAccess: false, depth: 0, pagination: false, limit: 0,
        select: { code: true }, // Payload luôn trả id.
        where: { and: [{ _status: { equals: 'published' } }, { rooms: { exists: false } }, { categories: { in: legacyCatIds } }] },
      });
      legacyRoomProductIds = legacy.docs.map((p) => p.id);
    }
    const where = buildProductWhere(filters, { ...s, legacyRoomProductIds });
    const limit = mode === 'upto' ? pageSize * filters.page : pageSize;
    const page = mode === 'upto' ? 1 : filters.page;
    // Rank only IDs and categories across pages, then hydrate the requested cards.
    if (s.room && filters.sort === 'recommended') {
      const rows = await payload.find({
        collection: 'products', locale, depth: 0, where, overrideAccess: false,
        pagination: false, limit: 0, sort: productSort(filters.sort), select: { categories: true },
      } as any);
      const ids = rankedIds(s.room, s.categoryIdsBySlug, rows.docs as { id: number }[], new Set(s.cabinetIds));
      const start = (page - 1) * limit;
      const selectedIds = ids.slice(start, start + limit).map(String);
      const chunks = [];
      for (let i = 0; i < selectedIds.length; i += 60) chunks.push(selectedIds.slice(i, i + 60));
      const cards = await Promise.all(chunks.map(chunk => getCardsByIds(chunk, locale)));
      if (cards.some(c => !c)) return null;
      return { items: cards.flatMap(c => c ?? []), total: ids.length, page: filters.page, hasMore: start + limit < ids.length };
    }
    const res = await payload.find({
      collection: 'products' as any,
      locale,
      fallbackLocale: false,
      depth: 1,
      where,
      sort: productSort(filters.sort),
      limit,
      page,
      overrideAccess: false,
      select: CARD_SELECT,
    } as any);
    const items = (res.docs as Doc[]).map((d) => catalogCard(d, locale)).filter((x): x is CardProduct => !!x);
    return { items, total: res.totalDocs, page: filters.page, hasMore: filters.page * pageSize < res.totalDocs };
  } catch (err) {
    warn('searchProducts', err);
    return null;
  }
}

/* Only the homepage rail is padded. Menu features and filtered lists remain strictly new. */
export async function getHomeArrivals(locale: Locale, limit = 6): Promise<CardProduct[]> {
  const fresh = await searchProducts({ filters: { ...EMPTY_FILTERS, avail: ['new'], sort: 'newest' }, locale, pageSize: limit });
  const items = fresh?.items ?? [];
  const target = Math.min(4, limit);
  if (!fresh || items.length >= target) return items;
  try {
    const payload = await getPayloadClient();
    const result = await payload.find({
      collection: 'products', locale, fallbackLocale: false, depth: 1, overrideAccess: false,
      where: { and: [{ _status: { equals: 'published' } }, { featured: { equals: true } }] },
      limit: target, sort: productSort('recommended'), select: CARD_SELECT,
    });
    const seen = new Set(items.map((p) => p.id));
    const additions = result.docs.map((d) => catalogCard(d, locale)).filter((p): p is CardProduct => !!p && !seen.has(p.id));
    return [...items, ...additions].slice(0, target);
  } catch (err) {
    warn('home featured products', err);
    return items;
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
      fallbackLocale: false,
      depth: 1,
      limit: clean.length,
      pagination: false,
      where: { and: [{ id: { in: clean.map(Number) } }, { _status: { equals: 'published' } }] },
      overrideAccess: false,
      select: CARD_SELECT,
    } as any);
    const byId = new Map((res.docs as Doc[]).map((d) => [String(d.id), d]));
    return clean.map((id) => byId.get(id)).filter(Boolean).map((d) => catalogCard(d!, locale)).filter((x): x is CardProduct => !!x);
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
      where: buildProductWhere(EMPTY_FILTERS, s),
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
      const roomSlugs = [...(s.roomSlugs ?? [])];
      for (const c of cats.values()) {
        titles[c.slug] = c.title;
        // Sản phẩm gán phòng thủ công có thể mang danh mục ngoài menu, ví dụ kệ sách trong phòng ngủ.
        if (catIds.has(c.id)) roomSlugs.push(c.slug);
        const ids = s.categoryIdsBySlug[c.slug].map(String);
        counts[c.slug] = docCats.filter((own) => ids.some((id) => own.has(id))).length;
      }
      return {
        materials: MATERIAL_VALUES.filter((v) => mats.has(v)),
        colors: COLOR_VALUES.filter((v) => cols.has(v)),
        sizes: ['s', 'm', 'l', 'xl'].filter((v) => sizes.has(v)),
        price: Number.isFinite(min) && Number.isFinite(max) ? { min, max } : null,
        categories: groupRoomCategories(s.room, roomSlugs, titles, counts, locale),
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
  products: { id: string; name: string; code: string; href: string; img: string; price?: string; soldOut?: boolean; status: string }[];
  categories: { title: string; href: string }[];
};

/** Gợi ý tức thì cho ô tìm kiếm trên Header. */
export async function suggest(q: string, locale: Locale): Promise<Suggestion | null> {
  const norm = normalizeQuery(q);
  if (norm.length < 1) return { products: [], categories: [] };
  const [res, cats] = await Promise.all([
    searchProducts({ filters: { ...EMPTY_FILTERS, q, sort: 'popular' }, locale, pageSize: 6 }),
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
    products: res.items.map((p) => ({ id: p.id, name: p.name, code: p.code, href: p.href, img: p.img, ...(p.price ? { price: p.price } : {}), soldOut: p.soldOut, status: p.status })),
    categories,
  };
}
