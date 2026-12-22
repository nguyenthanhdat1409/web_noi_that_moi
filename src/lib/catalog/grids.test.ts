import React, { createElement as h } from 'react';
import { renderToReadableStream, renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import NewArrivalsRail from '@/components/NewArrivalsRail';
import ProductBrowser from '@/components/catalog/ProductBrowser';
import { LocaleProvider } from '@/components/i18n/LocaleProvider';
import ProductListing from '@/components/ProductListing';
import StyleDetailPage from '@/app/(frontend)/[lang]/phong-cach/[slug]/page';
import type { CatalogCard } from './card';

vi.mock('@/components/catalog/SearchParamsSync', () => ({ default: () => null }));
vi.mock('@/components/catalog/useProductQuery', async () => {
  const { EMPTY_FILTERS } = await import('./filters');
  return {
    useProductQuery: () => ({
      filters: { ...EMPTY_FILTERS, sale: true },
      data: { items: [], total: 0, page: 1, hasMore: false },
      status: 'idle',
    }),
  };
});
vi.mock('@/components/cart/QuickAdd', () => ({ default: () => null }));

vi.mock('@/lib/cms', () => ({
  getSiteData: async () => ({ site: { zalo: 'https://zalo.me/test' } }),
  getHomeSections: async () => [],
}));
vi.mock('@/lib/draftPreview', () => ({ isDraftPreview: async () => false }));
vi.mock('@/components/Motion', () => ({ default: 'div' }));
vi.mock('@/lib/catalog', () => ({ getAllProductCards: async () => ({ fromCms: true, items: [item] }) }));
vi.mock('@/lib/catalog/search', () => ({
  getFacets: async () => ({}),
  searchProducts: async ({ scope }: { scope?: string }) =>
    scope ? { total: 0, items: [] } : { total: 1, items: [item] },
}));

beforeAll(() => vi.stubGlobal('React', React));
afterAll(() => vi.unstubAllGlobals());

const item: CatalogCard = {
  id: 'test', code: 'C836', name: 'Giường', material: 'Gỗ', status: 'Mới về',
  img: '', alt: '', href: '/san-pham/giuong', shortDescription: 'Mặt giường thoáng gió.',
};

describe('Short lists', () => {
  it.each([1, 2, 3, 4, 6])('renders %i products, with controls only for a full rail', (n) => {
    const items = Array.from({ length: n }, (_, i) => ({ ...item, id: String(i) + '-test' }));
    const html = renderToStaticMarkup(h(NewArrivalsRail, { items }));
    expect(html.match(/<article /g)).toHaveLength(n);
    expect(html.includes('new-rail-nav')).toBe(n >= 4);
    expect(html.includes('aria-roledescription="carousel"')).toBe(n >= 4);
    if (n === 1) expect(html).toContain(item.shortDescription);
  });

  it.each(['vi', 'en'] as const)('renders a localized sale empty state without unrelated cards in %s', (locale) => {
    const browser = h(ProductBrowser, {
      initial: null, suggestions: [item],
      facets: { categories: [], materials: [], colors: [], sizes: [], price: null },
    });
    const html = renderToStaticMarkup(h(LocaleProvider, { locale, children: browser }));
    expect(html).toContain(locale === 'vi' ? 'Hiện chưa có sản phẩm giảm giá' : 'There are currently no products on sale.');
    expect(html).toContain(locale === 'vi' ? 'Xem tất cả sản phẩm' : 'View all products');
    expect(html).toContain(locale === 'vi' ? 'href="/san-pham"' : 'href="/en/products"');
    expect(html).not.toContain('<article ');
  });
});


describe('Empty sections', () => {
  it.each(['vi', 'en'] as const)('suggests other products and offers showroom and Zalo on empty %s categories', async (locale) => {
    const page = await ProductListing({ locale, scope: 'ban-an', kicker: 'Bàn', title: 'Bàn ăn' });
    const html = await new Response(await renderToReadableStream(h(LocaleProvider, { locale, children: page }))).text();
    expect(html).toContain(locale === 'vi' ? 'Đặt lịch xem showroom' : 'Book a showroom visit');
    expect(html).toContain('href="https://zalo.me/test"');
    expect(html).toContain(item.name);
  });

  it.each([
    ['duong-dai', 'Ít đường nét. Nhiều cá tính.', true],
    ['moc-mac', 'Nắng sớm, gỗ mộc, chân trần.', false],
    ['toi-gian', 'Ít món hơn, sống nhiều hơn', false],
  ] as const)('keeps booking visible and only shows matching products on %s', async (slug, headline, matches) => {
    const page = await StyleDetailPage({ params: Promise.resolve({ lang: 'vi', slug }) });
    const html = renderToStaticMarkup(page);
    expect(html).toContain(headline);
    expect(html.match(/class="sd-p"/g)).toHaveLength(1);
    expect(html.includes('sd-products')).toBe(matches);
    expect(html).toContain('Đặt lịch xem showroom');
  });
});
