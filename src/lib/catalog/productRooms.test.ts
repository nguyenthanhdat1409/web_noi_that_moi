import { beforeEach, describe, expect, it, vi } from 'vitest';
import { activeFilterCount, buildProductWhere, EMPTY_FILTERS, parseFilters, serializeFilters } from './filters';
import { getProductPage } from './index';
import { legacyRoomCategories, suggestLegacyRooms } from './roomFilters';
import { getFacets, searchProducts } from './search';

const { find, findGlobal } = vi.hoisted(() => ({ find: vi.fn(), findGlobal: vi.fn() }));
vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('payload', () => ({ getPayload: async () => ({ find, findGlobal, destroy: vi.fn() }) }));
vi.mock('./related.server', () => ({ getRelatedProducts: async () => [] }));

const categories = [
  { id: 1, slug: 'tu-ke', title: 'Tủ & kệ' },
  { id: 2, slug: 'ke-sach-tu-sach', title: 'Kệ sách', parent: 1 },
  { id: 3, slug: 'giuong-go', title: 'Giường gỗ' },
  { id: 4, slug: 'den', title: 'Đèn' },
];
const mega = [{ title: 'Phòng ăn', href: '/phong-an/', items: [{ label: 'Tủ', href: '/danh-muc/tu-ke/' }] }];
let products: Record<string, unknown>[];
beforeEach(() => {
  products = [];
  find.mockReset().mockImplementation(async ({ collection }) => ({
    docs: collection === 'categories' ? categories : products, totalDocs: products.length,
  }));
  findGlobal.mockResolvedValue({ megaMenu: mega });
});

describe('Phòng sản phẩm', () => {
  it('xếp nhóm trước khi lấy trang tiếp theo và giữ lựa chọn giá của khách', async () => {
    products = [1, 3, 2].map(id => ({ id, categories: [id === 3 ? 3 : 4] }));
    const result = await searchProducts({
      locale: 'vi', scope: 'phong-ngu', mode: 'only', pageSize: 1, filters: { ...EMPTY_FILTERS, page: 2 },
    });
    expect(result).toMatchObject({ page: 2, total: 3, hasMore: true });
    expect(find).toHaveBeenLastCalledWith(expect.objectContaining({
      where: { and: [{ id: { in: [1] } }, { _status: { equals: 'published' } }] },
    }));
    // Theo giá: món có giá giữ thứ tự giá và đứng trước, món "Liên hệ" theo ưu tiên của phòng (giường trước đèn).
    products = [{ id: 9, categories: [4], hasPrice: true }, { id: 8, categories: [3], hasPrice: true }, { id: 1, categories: [4] }, { id: 3, categories: [3] }];
    for (const sort of ['price-asc', 'price-desc'] as const) {
      await searchProducts({ locale: 'vi', scope: 'phong-ngu', filters: { ...EMPTY_FILTERS, sort } });
      expect(find.mock.calls.at(-2)![0].sort).toContain(sort === 'price-asc' ? 'priceMin' : '-priceMin');
      expect(find.mock.calls.at(-1)![0].where.and[0]).toEqual({ id: { in: [9, 8, 3, 1] } });
    }
  });

  it('giữ các phòng hợp lệ qua URL, bỏ trùng và đếm chip', () => {
    const filters = parseFilters({ room: 'phong-ngu,x,phong-ngu,phong-lam-viec', cat: 'tu-ke' });
    expect(filters.rooms).toEqual(['phong-ngu', 'phong-lam-viec']);
    expect(activeFilterCount(filters)).toBe(3);
    expect(parseFilters(new URLSearchParams(serializeFilters(filters)))).toEqual(filters);
    expect(parseFilters({ room: 'phong-la' })).toEqual(EMPTY_FILTERS);
  });

  it('chỉ suy phòng nếu chưa gán, gộp nhiều phòng và lọc tiếp theo danh mục', () => {
    const filters = parseFilters({ room: 'phong-ngu,phong-lam-viec', cat: 'tu-ke' });
    expect(buildProductWhere(filters, {
      categoryIdsBySlug: { 'tu-ke': [1, 2] },
      roomCategoryIds: { 'phong-ngu': [3, 4], 'phong-lam-viec': [2, 4] },
    })).toEqual({ and: [
      { _status: { equals: 'published' } },
      { or: [
        { rooms: { in: ['phong-ngu', 'phong-lam-viec'] } },
        { and: [{ rooms: { exists: false } }, { categories: { in: [3, 4, 2] } }] },
      ] },
      { categories: { in: [1, 2] } },
    ] });
  });

  it('trang phòng, bộ lọc và danh sách lựa chọn dùng chung phạm vi gồm con cháu và món đi kèm', async () => {
    await searchProducts({ locale: 'vi', scope: 'phong-an', filters: EMPTY_FILTERS });
    await searchProducts({ locale: 'vi', filters: parseFilters({ room: 'phong-an' }) });
    await getFacets('phong-an', 'vi');
    const queries = find.mock.calls.map(([q]) => q).filter((q) => q.collection === 'products');
    expect(queries).toHaveLength(3);
    for (const query of queries) expect(query.where.and[1]).toEqual({ or: [
      { rooms: { in: ['phong-an'] } },
      { and: [{ rooms: { exists: false } }, { categories: { in: [1, 2, 4] } }] },
    ] });
  });

  it('hàng cũ có thể khớp phòng ngủ qua giường và bộ lọc qua kệ sách', async () => {
    products = [{ id: 88, categories: [2, 3], rooms: [] }];
    await searchProducts({ locale: 'vi', filters: parseFilters({ room: 'phong-ngu', cat: 'ke-sach-tu-sach' }) });
    const queries = find.mock.calls.map(([q]) => q).filter((q) => q.collection === 'products');
    expect(queries[0].where.and).toContainEqual({ categories: { in: [3, 4] } });
    expect(queries[1].where.and[1].or[1]).toEqual({ and: [{ rooms: { exists: false } }, { id: { in: [88] } }] });
    expect(queries[1].where.and[2]).toEqual({ categories: { in: [2] } });
  });

  it('bộ lọc trang phòng nhận danh mục ngoài menu của sản phẩm gán trực tiếp', async () => {
    products = [1, 2, 3].map((id) => ({ id, categories: [2], rooms: ['phong-ngu'] }));
    expect((await getFacets('phong-ngu', 'vi')).categories).toEqual([{ slug: 'ke-sach-tu-sach', title: 'Kệ sách' }]);
  });

  it('dry run bỏ qua phòng đã chọn, liệt kê mỗi phòng một lần và để trống khi cần duyệt', () => {
    const fallback = legacyRoomCategories(mega, { 'tu-ke': [1, 2], 'ke-sach-tu-sach': [2] });
    expect(suggestLegacyRooms({ rooms: ['phong-ngu'], categories: [2] }, fallback)).toBeNull();
    expect(suggestLegacyRooms({ rooms: [], categories: [1, { id: '2' }] }, fallback)).toEqual(['phong-an', 'phong-lam-viec']);
    expect(suggestLegacyRooms({ rooms: null, categories: [99] }, fallback)).toEqual([]);
  });

  it('script đọc đủ các trang và chỉ in đề xuất cho sản phẩm chưa chọn phòng', async () => {
    find.mockImplementation(async ({ collection, page }) => {
      if (collection === 'categories') return { docs: categories };
      if (page === 1) return { docs: [{ id: 10, code: 'A', categories: [2] }, { id: 11, rooms: ['phong-an'] }], hasNextPage: true };
      return { docs: [{ id: 12, code: 'B', categories: [] }], hasNextPage: false };
    });
    const output = vi.spyOn(console, 'log').mockImplementation(() => {});
    const stats = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await import('../../payload/seed/suggest-product-rooms');
      expect(output.mock.calls.map(([line]) => JSON.parse(line))).toEqual([
        { id: 10, code: 'A', categories: [2], rooms: ['phong-an', 'phong-lam-viec'] },
        { id: 12, code: 'B', categories: [], rooms: [] },
      ]);
      expect(stats).toHaveBeenCalledWith(expect.stringContaining('Đã có phòng 1'));
    } finally {
      output.mockRestore();
      stats.mockRestore();
    }
  });
});

describe('Breadcrumb sản phẩm', () => {
  it.each([1, { id: 1 }])('ưu tiên danh mục chính %j dù có danh mục con đứng trước', async (primaryCategory) => {
    products = [{ id: 10, categories: [2, { id: 1 }], primaryCategory }];
    expect((await getProductPage('ke'))?.crumb).toEqual({ label: 'Tủ & kệ', href: '/danh-muc/tu-ke' });
  });

  it.each([undefined, 3, 99])('dùng mục con khi danh mục chính %j trống hoặc không còn hợp lệ', async (primaryCategory) => {
    products = [{ id: 10, categories: [1, 2], primaryCategory }];
    expect((await getProductPage('ke'))?.crumb?.href).toBe('/danh-muc/ke-sach-tu-sach');
  });
});
