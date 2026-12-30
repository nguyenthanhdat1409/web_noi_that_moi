import { beforeEach, expect, it, vi } from 'vitest';
import sitemap from '@/app/sitemap';
import { localizePath } from '../i18n/routing';
import { getPageDoc, getPolicyDoc, getPostCards, getPostPage, getProductPage } from './index';

const find = vi.hoisted(() => vi.fn());
vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('payload', () => ({ getPayload: async () => ({ find }) }));

beforeEach(() => {
  find.mockReset().mockResolvedValue({ docs: [] });
});

const content = { root: { children: [{ type: 'paragraph', children: [{ text: 'Delivery' }] }] } };

it('keeps translated pages and Vietnamese pages intact', async () => {
  const page = { title: 'Delivery', slug: 'delivery', layout: [{ blockType: 'richText', content }] };
  find.mockResolvedValueOnce({ docs: [page] });
  expect(await getPageDoc('delivery', false, 'en')).toEqual(page);
  const viPage = { title: 'Giao hàng', slug: 'giao-hang', layout: [] };
  find.mockResolvedValueOnce({ docs: [viPage] });
  expect(await getPageDoc('giao-hang')).toEqual(viPage);
});

it('shows a notice for incomplete policy blocks even when matched by policy type', async () => {
  find.mockResolvedValueOnce({ docs: [] }).mockResolvedValueOnce({ docs: [] }).mockResolvedValueOnce({
    docs: [{ title: 'Payment', layout: [{ blockType: 'richText', content: null }], seo: { title: 'Thanh toán' } }],
  });
  expect(await getPolicyDoc('thanh-toan', false, 'en')).toMatchObject({
    title: expect.stringContaining('not yet available in English'), layout: [], seo: null,
  });
  for (const [query] of find.mock.calls) expect(query).toMatchObject({ locale: 'en', fallbackLocale: false });
});

it('distinguishes missing translations from missing articles and avoids Vietnamese card defaults', async () => {
  for (const doc of [{ title: ' ', content }, { title: 'Delivery', content: null }]) {
    find.mockResolvedValueOnce({ docs: [doc] });
    expect(await getPostPage('delivery', false, 'en')).toEqual({ translationMissing: true });
  }
  expect(await getPostPage('unknown', false, 'en')).toBeNull();
  expect((await getPostCards(false, 'en')).items).toEqual([]);
  for (const [query] of find.mock.calls) expect(query.fallbackLocale).toBe(false);
});

it('keeps an untranslated product identifiable by code', async () => {
  find.mockResolvedValueOnce({ docs: [{ id: 10, code: 'LF10', slug: 'ban' }] });
  expect((await getProductPage('ban', false, 'en'))?.view.name).toBe('LF10 – Translation pending');
});

it('lists menu policies and both directions of published collection membership in both locales', async () => {
  find.mockImplementation(async ({ collection, select }) => {
    if (collection === 'products') return { docs: [{ id: 1, collections: [10] }] };
    if (collection === 'product-collections') return { docs: [
      { id: 10, slug: 'assigned' }, { id: 11, slug: 'curated', products: select.products ? [1] : [] },
      { id: 12, slug: 'stale', products: [999] }, { id: 13, slug: 'empty' },
    ] };
    return { docs: [] };
  });
  const paths = (await sitemap()).map(({ url }) => new URL(url).pathname);
  for (const locale of ['vi', 'en'] as const) {
    for (const slug of ['assigned', 'curated']) expect(paths).toContain(localizePath(`/thuong-hieu/${slug}`, locale));
    for (const slug of ['empty', 'stale']) expect(paths).not.toContain(localizePath(`/thuong-hieu/${slug}`, locale));
    for (const slug of ['thanh-toan', 'bao-hanh', 'doi-tra', 'giao-hang-lap-dat']) {
      expect(paths).toContain(localizePath(`/chinh-sach/${slug}`, locale));
    }
  }
  expect(paths).not.toContain('/chinh-sach/doi-tra-bao-hanh');
});
