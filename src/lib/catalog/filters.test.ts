import { describe, expect, it } from 'vitest';
import { normalizeSearch, sizeGroupOf } from './facets';
import { EMPTY_FILTERS, SORT_OPTIONS, activeFilterCount, buildProductWhere, isDefaultQuery, parseFilters, productSort, serializeFilters } from './filters';

describe('parseFilters / serializeFilters', () => {
  it('đọc URL query, bỏ giá trị lạ', () => {
    const f = parseFilters(new URLSearchParams('q= ban an &cat=phong-an,ban-an&mat=go-cam-xe,xyz&color=nau-tram&size=m,huge&min=5.000.000&max=20000000&stock=1&sort=price-asc&page=3'));
    expect(f).toEqual({
      q: 'ban an',
      cats: ['phong-an', 'ban-an'],
      rooms: [],
      materials: ['go-cam-xe'],
      colors: ['nau-tram'],
      sizes: ['m'],
      priceMin: 5_000_000,
      priceMax: 20_000_000,
      inStock: true,
      avail: [],
      sale: false,
      sort: 'price-asc',
      page: 3,
    });
  });

  it('mặc định an toàn khi query rỗng / sai', () => {
    expect(parseFilters({})).toEqual(EMPTY_FILTERS);
    const f = parseFilters({ sort: 'hack', page: '-4', min: 'abc', cat: '<script>' });
    expect(f.sort).toBe('price-asc');
    expect(f.page).toBe(1);
    expect(f.priceMin).toBeUndefined();
    expect(f.cats).toEqual([]);
  });

  it('đảo min/max khi nhập ngược, giới hạn số trang', () => {
    const f = parseFilters({ min: '9000000', max: '1000000', page: '999' });
    expect([f.priceMin, f.priceMax]).toEqual([1_000_000, 9_000_000]);
    expect(f.page).toBe(20);
  });

  it('serialize ổn định, bỏ mặc định, round-trip', () => {
    const f = { ...EMPTY_FILTERS, materials: ['go-soi'], sort: 'newest' as const, page: 2, inStock: true };
    const qs = serializeFilters(f);
    expect(qs).toBe('mat=go-soi&stock=1&sort=newest&page=2');
    expect(parseFilters(new URLSearchParams(qs))).toEqual(f);
    expect(serializeFilters(EMPTY_FILTERS)).toBe('');
    expect(isDefaultQuery({ ...EMPTY_FILTERS, page: 4 })).toBe(true);
  });

  it('tình trạng hàng + giảm giá (link từ menu)', () => {
    const f = parseFilters(new URLSearchParams('avail=new,hack,made-to-order&sale=1'));
    expect(f.avail).toEqual(['new', 'made-to-order']);
    expect(f.sale).toBe(true);
    expect(serializeFilters(f)).toBe('avail=new%2Cmade-to-order&sale=1');
    expect(activeFilterCount(f)).toBe(3);
  });

  it('đếm bộ lọc đang bật', () => {
    expect(activeFilterCount({ ...EMPTY_FILTERS, materials: ['go-soi', 'da'], priceMin: 1, priceMax: 2, inStock: true, q: 'x' })).toBe(4);
  });
});

describe('buildProductWhere', () => {
  it('chỉ sản phẩm đã xuất bản khi không lọc', () => {
    expect(buildProductWhere(EMPTY_FILTERS)).toEqual({ _status: { equals: 'published' } });
  });

  it('ghép đủ điều kiện', () => {
    const w = buildProductWhere(
      { ...EMPTY_FILTERS, q: 'Bàn Ăn', cats: ['ban-an'], materials: ['go-soi'], colors: ['den'], sizes: ['xl'], priceMin: 1_000_000, priceMax: 5_000_000, inStock: true },
      { scopeCategoryIds: [1, 2], categoryIdsBySlug: { 'ban-an': [2] } },
    ) as { and: unknown[] };
    expect(w.and).toEqual([
      { _status: { equals: 'published' } },
      { categories: { in: [1, 2] } },
      { searchText: { contains: ' ban' } },
      { searchText: { contains: ' an' } },
      { categories: { in: [2] } },
      { or: [{ materials: { in: ['go-soi'] } }, { 'variants.materialType': { in: ['go-soi'] } }] },
      { or: [{ colors: { in: ['den'] } }, { 'variants.colorFamily': { in: ['den'] } }] },
      { or: [{ and: [{ lengthCm: { greater_than_equal: 220 } }] }, { and: [{ 'variants.lengthCm': { greater_than_equal: 220 } }] }] },
      { priceMax: { greater_than_equal: 1_000_000 } },
      { priceMin: { less_than_equal: 5_000_000 } },
      { inStockAny: { equals: true } },
      { availability: { in: ['in-stock', 'new'] } },
    ]);
  });

  it('lọc hàng có sẵn loại hàng hết kho nhưng vẫn giữ hàng đặt làm khi chọn cả hai', () => {
    const w = buildProductWhere({ ...EMPTY_FILTERS, avail: ['in-stock', 'made-to-order'] }) as { and: unknown[] };
    expect(w.and[2]).toEqual({ or: [{ inStockAny: { equals: true } }, { availability: { equals: 'made-to-order' } }] });
  });

  it('lọc tình trạng hàng / giảm giá', () => {
    const w = buildProductWhere({ ...EMPTY_FILTERS, avail: ['new'], sale: true }) as { and: unknown[] };
    expect(w.and.slice(1)).toEqual([
      { availability: { in: ['new'] } },
      { inStockAny: { equals: true } },
      { onSale: { equals: true } },
    ]);
  });

  it('danh mục không tồn tại → không khớp sản phẩm nào (thay vì bỏ lọc)', () => {
    const w = buildProductWhere({ ...EMPTY_FILTERS, cats: ['khong-co'] }, { categoryIdsBySlug: {} }) as { and: unknown[] };
    expect(w.and[1]).toEqual({ categories: { in: [-1] } });
  });
});

describe('productSort', () => {
  it('dropdown chỉ có 2 lựa chọn theo giá, mặc định thấp đến cao và không ghi lên URL', () => {
    expect(SORT_OPTIONS).toEqual(['price-asc', 'price-desc']);
    expect(EMPTY_FILTERS.sort).toBe('price-asc');
    expect(serializeFilters(EMPTY_FILTERS)).toBe('');
    expect(serializeFilters({ ...EMPTY_FILTERS, sort: 'price-desc' })).toBe('sort=price-desc');
  });

  it('giá: sản phẩm có giá trước, "Liên hệ" sau', () => {
    expect(productSort('price-asc')).toEqual(['-hasPrice', 'priceMin', 'sortOrder', '-createdAt']);
    expect(productSort('price-desc')).toEqual(['-hasPrice', '-priceMin', 'sortOrder', '-createdAt']);
    // "Hàng mới": nhãn Mới về lên đầu, rồi mới nhất; "Giảm giá": đang giảm giá lên đầu.
    expect(productSort('newest')).toEqual(['-isNew', '-createdAt']);
    expect(productSort('sale')[0]).toBe('-onSale');
    expect(productSort('popular').slice(0, 2)).toEqual(['-bestSeller', '-popularity']);
    expect(productSort('recommended')[0]).toBe('sortOrder');
  });
});

describe('facets', () => {
  it('tìm không dấu', () => {
    expect(normalizeSearch('Bàn Ăn Gỗ ĐỎ – C852')).toBe('ban an go do c852');
    expect(normalizeSearch('  giường   ngủ ')).toBe('giuong ngu');
  });
  it('nhóm kích thước theo chiều dài', () => {
    expect(sizeGroupOf(90)).toBe('s');
    expect(sizeGroupOf(100)).toBe('m');
    expect(sizeGroupOf(180)).toBe('l');
    expect(sizeGroupOf(240)).toBe('xl');
    expect(sizeGroupOf(0)).toBeUndefined();
    expect(sizeGroupOf(null)).toBeUndefined();
  });
});
