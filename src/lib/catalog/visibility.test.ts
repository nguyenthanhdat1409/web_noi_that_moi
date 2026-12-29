import { beforeEach, describe, expect, it, vi } from 'vitest';
import { footerColumns } from '@/data/menu';
import { getStyleDetail, productsForStyle } from '@/data/styles';
import { localizePath } from '../i18n/routing';
import { filterFooterColumns, getHeaderMenu } from '../menu';
import { getCollectionPage, getCollections } from './collections';
import { buildProductWhere, parseFilters, serializeFilters } from './filters';
import { getHomeArrivals } from './search';
import { getAllProductCards } from './index';

const { find, count } = vi.hoisted(() => ({ find: vi.fn(), count: vi.fn() }));
vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('payload', () => ({ getPayload: async () => ({ find, count, findGlobal: async () => ({}) }) }));

const cats = [
  { id: 1, slug: 'ban' }, { id: 2, slug: 'ban-an', parent: 1 }, { id: 3, slug: 'ban-an-nho', parent: 2 },
  { id: 4, slug: 'tu' }, { id: 5, slug: 'den-trang-tri' },
];
const product = (id: number, code = String(id)) => ({ id, code, name: 'Gỗ óc chó', slug: code, shortDescription: 'Mô tả ngắn' });
let products: Record<string, unknown>[];
let collections: Record<string, unknown>[];
beforeEach(() => {
  products = [];
  collections = [];
  count.mockResolvedValue({ totalDocs: 0 });
  find.mockReset().mockImplementation(async ({ collection, where, select }) => {
    if (collection === 'categories') return { docs: cats };
    expect(where).toBeDefined();
    const clauses = where.and ?? [where];
    const slug = clauses.find((w: { slug?: unknown }) => w.slug)?.slug?.equals;
    if (collection === 'product-collections') return { docs: collections.filter((c) => !slug || c.slug === slug) };
    const ids = clauses.find((w: { id?: unknown }) => w.id)?.id?.in;
    const docs = products.filter((p) => !ids || ids.includes(p.id));
    if (select?.categories && !select.name) expect(where).toEqual({ _status: { equals: 'published' } });
    return { docs, totalDocs: docs.length };
  });
});

describe('Public navigation', () => {
  it.each(['vi', 'en'] as const)('filters the sale shortcut and legacy links in %s', async (locale) => {
    const menu = await getHeaderMenu(locale);
    const href = menu.products.shortcuts.at(-1)!.href;
    expect(localizePath(href, locale)).toBe(locale === 'vi' ? '/san-pham?sale=1' : '/en/products?sale=1');
    for (const query of [href.split('?')[1], 'sort=sale']) {
      const f = parseFilters(new URLSearchParams(query));
      expect(serializeFilters(f)).toBe('sale=1');
      expect(buildProductWhere(f)).toEqual({ and: [{ _status: { equals: 'published' } }, { onSale: { equals: true } }] });
    }
  });

  it('hides empty groups except Decor and restores both ancestors of a published item in header and footer', async () => {
    const empty = (await getHeaderMenu('vi')).products.columns;
    expect(empty.map((c) => c.key)).toEqual(['den-trang-tri']);
    expect(empty[0].items).toHaveLength(9);
    products = [{ id: 10, categories: [{ id: 3 }] }, { id: 11, categories: [4] }];
    const menu = await getHeaderMenu('en');
    expect(menu.products.columns.map((c) => c.key)).toEqual(['ban', 'tu', 'den-trang-tri']);
    expect(menu.products.columns[0].items.map((i) => i.href)).toEqual(['/danh-muc/ban-an']);
    expect(menu.products.columns[1].items).toEqual([]);
    const [catalog, support] = filterFooterColumns(footerColumns('en'), menu);
    expect(catalog.links.map((i) => i.href)).toEqual(['/san-pham', '/danh-muc/ban', '/danh-muc/tu', '/danh-muc/den-trang-tri']);
    expect(support).toEqual(footerColumns('en')[1]);
  });
});

describe('Collections', () => {
  it('hides empty and stale collections, then restores a product-side assignment in menu and index', async () => {
    collections = [{ id: 50, slug: 'tu-son-mau', products: [999] }];
    expect(await getCollections()).toEqual([]);
    expect(await getCollectionPage('tu-son-mau')).toBeNull();
    products = [{ ...product(10), categories: [4], collections: [50] }];
    expect((await getCollections())?.[0].lead).toBe('Một chiếc tủ, cả căn phòng sáng lên. Sơn nhiều lớp, chà tay, pha đúng màu bạn mang tới.');
    expect((await getCollectionPage('tu-son-mau'))?.products.map((p) => p.id)).toEqual(['10']);
  });

  it('shows a published collection with content but no products in the menu, index and page', async () => {
    collections = [{ id: 60, slug: 'bo-moi', title: 'Bộ mới', products: [], description: { root: { children: [{ text: 'Nội dung.' }] } } }];
    expect((await getCollections())?.map((c) => c.slug)).toEqual(['bo-moi']);
    expect(await getCollectionPage('bo-moi')).toMatchObject({ title: 'Bộ mới', products: [] });
    expect((await getHeaderMenu()).collections.columns[0].items).toEqual([{ label: 'Bộ mới', href: '/bo-suu-tap/bo-moi' }]);
  });

  it('sends the bedding tile to its collection only when that collection is live', async () => {
    const tile = async () => (await getHeaderMenu()).rooms.rooms.at(-1)?.href;
    expect(await tile()).toBe('/bo-suu-tap');
    collections = [{ id: 61, slug: 'men-goi-nhung', title: 'Mền gối nhung', products: [10] }];
    products = [product(10)];
    expect(await tile()).toBe('/bo-suu-tap/men-goi-nhung');
  });

  it('keeps admin copy and order, deduplicates assignments and handles missing descriptions', async () => {
    const description = { root: { children: [{ text: 'Mô tả mới.' }] } };
    collections = [
      { id: 50, slug: 'phan-nan', products: [{ id: 12 }, 10, 999], description },
      { id: 51, slug: 'tay-nam-dong', products: [10] },
    ];
    products = [{ ...product(10), collections: [50] }, { ...product(11), collections: [{ id: 50 }] }, product(12)];
    const page = await getCollectionPage('phan-nan');
    expect(page?.description).toEqual(description);
    expect(page?.products.map((p) => p.id)).toEqual(['12', '10', '11']);
    expect((await getCollectionPage('tay-nam-dong'))?.description).toBe('Chi tiết nhỏ nhất, cũng là thứ bạn chạm vào nhiều nhất.');
  });
});

describe('Product grids', () => {
  it('fills from published featured products only, keeping new arrivals first', async () => {
    find.mockImplementation(async ({ collection, where }) => {
      if (collection === 'categories') return { docs: cats };
      const docs = where.and.some((c: { featured?: unknown }) => c.featured) ? [1, 2, 3, 4] : [3];
      return { docs: docs.map((id) => product(id)), totalDocs: docs.length };
    });
    const cards = await getHomeArrivals('vi');
    expect(cards.map((p) => p.id)).toEqual(['3', '1', '2', '4']);
    expect(cards[0]).toHaveProperty('shortDescription', 'Mô tả ngắn');
    expect(find.mock.calls.at(-1)?.[0].where).toEqual({ and: [{ _status: { equals: 'published' } }, { featured: { equals: true } }] });
  });

  it('leaves a full rail intact and skips the featured lookup', async () => {
    products = Array.from({ length: 6 }, (_, i) => product(i));
    expect(await getHomeArrivals('en')).toHaveLength(6);
    expect(find.mock.calls.filter(([q]) => q.collection === 'products')).toHaveLength(1);
  });

  it('uses exact codes for legacy products, ignores material keywords and respects overrides', async () => {
    products = [product(1, 'C836'), { ...product(2, 'C485'), styles: [] }, product(3, 'C819')];
    const codes = async (slug: string) => productsForStyle(getStyleDetail(slug)!, (await getAllProductCards()).items).map((p) => p.code);
    expect(await codes('duong-dai')).toEqual(['C836']);
    expect(await codes('toi-gian')).toEqual(['C485']);
    expect(await codes('moc-mac')).toEqual([]);
    products[1].styles = ['duong-dai', 'moc-mac'];
    expect(await codes('duong-dai')).toEqual(['C836', 'C485']);
    expect(await codes('toi-gian')).toEqual([]);
    expect(await codes('moc-mac')).toEqual(['C485']);
  });
});
