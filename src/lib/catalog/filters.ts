// Trạng thái bộ lọc / sắp xếp sản phẩm ⇄ URL query ⇄ điều kiện truy vấn Payload (where + sort).
// Thuần TypeScript (không import Payload) để test được và dùng chung client / server.
import { ROOM_SLUGS, type RoomSlug } from '@/data/catalog';
import { COLOR_VALUES, MATERIAL_VALUES, SIZE_GROUPS, SIZE_VALUES, normalizeQuery } from './facets';

export const SORTS = ['recommended', 'newest', 'price-asc', 'price-desc', 'popular', 'sale'] as const;
export type SortKey = (typeof SORTS)[number];
export const DEFAULT_SORT: SortKey = 'recommended';
export const PAGE_SIZE = 24;
/** Lối tắt trong menu Sản phẩm (Hàng mới · Bán chạy · Giảm giá): trang /san-pham tính sẵn kết quả ở server để hiện đúng thứ tự ngay. */
export const SHORTCUT_SORTS: SortKey[] = ['newest', 'popular'];
export const MAX_PAGE = 20;

/** Tình trạng hàng (trường "availability" của sản phẩm = nhãn trên thẻ sản phẩm). */
export const AVAILABILITY_VALUES = ['in-stock', 'new', 'made-to-order'] as const;

export type Filters = {
  q: string;
  /** Slug danh mục (lọc trong phạm vi trang hiện tại). */
  cats: string[];
  rooms: RoomSlug[];
  materials: string[];
  colors: string[];
  sizes: string[];
  priceMin?: number;
  priceMax?: number;
  inStock: boolean;
  /** Tình trạng hàng: Có sẵn tại showroom / Mới về / Nhận đặt làm (?avail=new,in-stock). */
  avail: string[];
  /** Chỉ sản phẩm đang có giá khuyến mãi (?sale=1). */
  contact?: boolean;
  sale: boolean;
  sort: SortKey;
  /** Số trang đã tải (nút "Xem thêm" tăng dần). */
  page: number;
};

export const EMPTY_FILTERS: Filters = { q: '', cats: [], rooms: [], materials: [], colors: [], sizes: [], inStock: false, avail: [], sale: false, sort: DEFAULT_SORT, page: 1 };

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

const get = (src: ParamSource, key: string): string | undefined => {
  if (src instanceof URLSearchParams) return src.get(key) ?? undefined;
  const v = src[key];
  return Array.isArray(v) ? v[0] : v;
};

const list = (raw: string | undefined, allowed?: readonly string[], max = 20) =>
  [...new Set((raw ?? '').split(',').map((s) => s.trim()).filter(Boolean))]
    .filter((v) => !allowed || allowed.includes(v))
    .filter((v) => /^[a-z0-9-]{1,80}$/.test(v))
    .slice(0, max);

const money = (raw: string | undefined): number | undefined => {
  if (!raw) return undefined;
  const n = Number(raw.replace(/[^\d]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10_000_000_000) : undefined;
};

/** URL query → Filters (giá trị lạ bị bỏ qua, không bao giờ ném lỗi). */
export function parseFilters(src: ParamSource): Filters {
  const sortRaw = get(src, 'sort');
  const sort = (SORTS as readonly string[]).includes(sortRaw ?? '') ? (sortRaw as SortKey) : DEFAULT_SORT;
  let priceMin = money(get(src, 'min'));
  let priceMax = money(get(src, 'max'));
  if (priceMin !== undefined && priceMax !== undefined && priceMin > priceMax) [priceMin, priceMax] = [priceMax, priceMin];
  const page = Math.min(Math.max(1, Math.floor(Number(get(src, 'page')) || 1)), MAX_PAGE);
  return {
    q: (get(src, 'q') ?? '').trim().slice(0, 100),
    cats: list(get(src, 'cat')),
    rooms: list(get(src, 'room'), ROOM_SLUGS) as RoomSlug[],
    materials: list(get(src, 'mat'), MATERIAL_VALUES),
    colors: list(get(src, 'color'), COLOR_VALUES),
    sizes: list(get(src, 'size'), SIZE_VALUES),
    priceMin,
    priceMax,
    ...(get(src,'contact') === '1' ? { contact:true, priceMin:undefined, priceMax:undefined } : {}),
    inStock: get(src, 'stock') === '1',
    avail: list(get(src, 'avail'), AVAILABILITY_VALUES),
    // Links from the old menu used sort=sale. Normalise them to a removable filter.
    sale: get(src, 'sale') === '1' || sort === 'sale',
    sort: sort === 'sale' ? DEFAULT_SORT : sort,
    page,
  };
}

/** Filters → query string ổn định (thứ tự cố định, bỏ giá trị mặc định) để chia sẻ link / back-forward. */
export function serializeFilters(f: Filters): string {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.cats.length) p.set('cat', f.cats.join(','));
  if (f.rooms.length) p.set('room', f.rooms.join(','));
  if (f.materials.length) p.set('mat', f.materials.join(','));
  if (f.colors.length) p.set('color', f.colors.join(','));
  if (f.sizes.length) p.set('size', f.sizes.join(','));
  if (f.priceMin !== undefined) p.set('min', String(f.priceMin));
  if (f.priceMax !== undefined) p.set('max', String(f.priceMax));
  if (f.inStock) p.set('stock', '1');
  if (f.avail.length) p.set('avail', f.avail.join(','));
  if (f.contact) p.set('contact', '1');
  if (f.sale) p.set('sale', '1');
  if (f.sort !== DEFAULT_SORT) p.set('sort', f.sort);
  if (f.page > 1) p.set('page', String(f.page));
  return p.toString();
}

/** Số bộ lọc đang bật (không tính từ khoá, sắp xếp, trang). */
export const activeFilterCount = (f: Filters) =>
  f.cats.length + f.rooms.length + f.materials.length + f.colors.length + f.sizes.length + (f.priceMin !== undefined || f.priceMax !== undefined ? 1 : 0) + (f.inStock ? 1 : 0) + f.avail.length + (f.sale ? 1 : 0) + (f.contact ? 1 : 0);

export const isDefaultQuery = (f: Filters) => serializeFilters({ ...f, page: 1 }) === '';

// ---------------------------------------------------------------------------
// Payload query
// ---------------------------------------------------------------------------

export type Where = Record<string, unknown>;

export type QueryScope = {
  /** Trang phòng cố định phạm vi. /san-pham lấy hợp các phòng đã chọn. */
  room?: RoomSlug;
  cabinetIds?: number[];
  decorIds?: number[];
  roomCategoryIds?: Partial<Record<RoomSlug, number[]>>;
  /** Tách điều kiện danh mục suy phòng khi bộ lọc có thể khớp một danh mục khác của cùng sản phẩm. */
  legacyRoomProductIds?: (string | number)[];
  /** Id danh mục phạm vi trang (đã gồm danh mục con). Rỗng/undefined = toàn bộ sản phẩm. */
  scopeCategoryIds?: (string | number)[];
  /** slug → id các danh mục (đã gồm danh mục con) cho bộ lọc "Danh mục". */
  categoryIdsBySlug?: Record<string, (string | number)[]>;
  /** Chỉ sản phẩm đã xuất bản (mặc định true). */
  publishedOnly?: boolean;
};

const lengthRange = (field: string, min: number, max: number | undefined): Where => ({
  and: [{ [field]: { greater_than_equal: min } }, ...(max !== undefined ? [{ [field]: { less_than: max } }] : [])],
});

export function legacyCategoryIds(f: Filters, scope: QueryScope) {
  const rooms = scope.room ? [scope.room] : f.rooms;
  return [...new Set(rooms.flatMap((room) => scope.roomCategoryIds?.[room] ?? []))];
}

/** Filters → điều kiện `where` cho payload.find({ collection: 'products' }). */
export function buildProductWhere(f: Filters, scope: QueryScope = {}): Where {
  const and: Where[] = [];
  if (scope.publishedOnly !== false) and.push({ _status: { equals: 'published' } });

  if (scope.scopeCategoryIds) and.push({ categories: { in: scope.scopeCategoryIds.length ? scope.scopeCategoryIds : [-1] } });

  const rooms = scope.room ? [scope.room] : f.rooms;
  if (rooms.length) {
    const ids = scope.legacyRoomProductIds ?? legacyCategoryIds(f, scope);
    const fallback = scope.legacyRoomProductIds ? { id: { in: ids } } : { categories: { in: ids } };
    const assigned = { rooms: { in: rooms } };
    const alternatives: Where[] = [assigned];
    if (rooms.includes('phong-tho')) {
      if (scope.decorIds?.length) alternatives.push({ categories: { in: scope.decorIds } });
      if (scope.cabinetIds?.length) alternatives.push({ id: { in: scope.cabinetIds } });
    }
    const direct = alternatives.length > 1 ? { or: alternatives } : assigned;
    // hasMany trống không có hàng trong bảng nối. Đã chọn bất kỳ phòng nào thì bỏ hẳn suy đoán.
    and.push(ids.length ? {
      or: [direct, { and: [{ rooms: { exists: false } }, fallback] }],
    } : direct);
  }

  const q = normalizeQuery(f.q);
  // Mỗi từ phải khớp ĐẦU một từ trong searchText (lưu dạng " ban an chan xeo ...") → gõ không dấu,
  // sai thứ tự từ, gõ dở ("ban a") vẫn khớp; "an" không khớp giữa chữ "ban".
  if (q) for (const w of q.split(' ').slice(0, 8)) and.push({ searchText: { contains: ` ${w}` } });

  if (f.cats.length) {
    const ids = f.cats.flatMap((slug) => scope.categoryIdsBySlug?.[slug] ?? []);
    and.push({ categories: { in: ids.length ? [...new Set(ids)] : [-1] } });
  }

  if (f.materials.length) and.push({ or: [{ materials: { in: f.materials } }, { 'variants.materialType': { in: f.materials } }] });
  if (f.colors.length) and.push({ or: [{ colors: { in: f.colors } }, { 'variants.colorFamily': { in: f.colors } }] });

  if (f.sizes.length) {
    const groups = SIZE_GROUPS.filter((g) => f.sizes.includes(g.value));
    and.push({
      or: groups.flatMap((g) => [lengthRange('lengthCm', g.min, g.max), lengthRange('variants.lengthCm', g.min, g.max)]),
    });
  }

  if (f.priceMin !== undefined) and.push({ priceMax: { greater_than_equal: f.priceMin } });
  if (f.priceMax !== undefined) and.push({ priceMin: { less_than_equal: f.priceMax } });

  if (f.inStock) and.push({ inStockAny: { equals: true } }, { availability: { in: ['in-stock', 'new'] } });
  if (f.avail.length) {
    and.push({ availability: { in: f.avail } });
    if (!f.inStock && f.avail.some((v) => v !== 'made-to-order')) {
      const stocked = { inStockAny: { equals: true } };
      and.push(f.avail.includes('made-to-order') ? { or: [stocked, { availability: { equals: 'made-to-order' } }] } : stocked);
    }
  }
  if (f.contact) and.push({ hasPrice: { equals: false } });
  if (f.sale) and.push({ onSale: { equals: true } });

  return and.length === 1 ? and[0] : { and };
}

/** Sắp xếp Payload (nhiều cột). Sản phẩm "Liên hệ" (chưa có giá) luôn đứng sau khi sắp theo giá. */
export function productSort(sort: SortKey): string[] {
  switch (sort) {
    // "Hàng mới": sản phẩm có nhãn "Mới về" lên đầu, sau đó mới nhất trước.
    case 'newest':
      return ['-isNew', '-createdAt'];
    // "Giảm giá": sản phẩm đang giảm giá lên đầu, phần còn lại theo thứ tự đề xuất.
    case 'sale':
      return ['-onSale', 'sortOrder', '-createdAt'];
    case 'price-asc':
      return ['-hasPrice', 'priceMin', 'sortOrder'];
    case 'price-desc':
      return ['-hasPrice', '-priceMin', 'sortOrder'];
    // "Bán chạy": sản phẩm admin đánh dấu "Bán chạy" lên đầu, rồi bán nhiều nhất (cộng dồn theo đơn web).
    case 'popular':
      return ['-bestSeller', '-popularity', '-featured', 'sortOrder', '-createdAt'];
    default:
      return ['sortOrder', '-createdAt'];
  }
}
