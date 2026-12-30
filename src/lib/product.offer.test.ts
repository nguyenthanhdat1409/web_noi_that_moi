import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { getProductPage } from './catalog';
import { suggest } from './catalog/search';
import { mapProductCard } from './cms';
import { displayPrice, isSoldOut, type ProductDetailView } from './product';
import { productJsonLd } from './jsonld';
import ProductSpecs from '@/components/ProductSpecs';
import ProductDetail from '@/components/ProductDetail';
import { LocaleProvider } from '@/components/i18n/LocaleProvider';
import { POST } from '@/app/(frontend)/api/booking/route';

const { find, create } = vi.hoisted(() => ({ find: vi.fn(), create: vi.fn() }));
vi.mock('payload', () => ({ getPayload: async () => ({ find, create }) }));
vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.mock('@/components/wishlist/WishlistHeart', () => ({ default: () => null }));
vi.mock('@/components/cart/CartProvider', async () => {
  const { CART_DICT } = await import('./cart/i18n');
  return { useCart: () => ({ t: CART_DICT.vi, hydrated: false }) };
});
vi.stubGlobal('React', React);
afterAll(() => vi.unstubAllGlobals());

const p: ProductDetailView = {
  id: '42', name: 'Giường', code: 'C836', slug: 'giuong', material: '', images: [],
  status: 'Có sẵn tại showroom', availability: 'in-stock', price: 28_900_000,
  variants: [
    { code: 'C836-16', size: '1m6', price: 28_900_000, inStock: true, stock: 0, lengthCm: 205, widthCm: 165, heightCm: 105 },
    { code: 'C836-18', size: '1m8', price: 31_800_000, inStock: true, stock: 3, lengthCm: 205, widthCm: 185, heightCm: 105 },
  ],
};
const site = { zalo: 'https://zalo.me/0900000000', phone: '0900000000', phoneDisplay: '0900000000' };
const detail = (product: ProductDetailView, locale: 'vi' | 'en' = 'vi') => {
  const children = React.createElement(ProductDetail, { p: product, site });
  const providerProps = { locale, children };
  return renderToStaticMarkup(React.createElement(LocaleProvider, providerProps));
};

describe('Giá và tồn kho ngoài web', () => {
  it('ánh xạ đúng các trường giá, kích thước chi tiết và trạng thái gợi ý', async () => {
    find.mockImplementation(async ({ collection }) => ({
      docs: collection === 'products' ? [{ ...p, priceType: 'range', priceFrom: 10, priceTo: 30 }] : [],
      totalDocs: 1,
    }));
    const page = await getProductPage(p.slug);
    expect(page?.view).toMatchObject({ priceType: 'range', priceFrom: 10, priceTo: 30, availability: 'in-stock' });
    expect(page?.view.variants[1]).toMatchObject({ lengthCm: 205, widthCm: 185, heightCm: 105 });
    expect((await suggest('giuong', 'en'))?.products[0]).toMatchObject({ price: '28.900.000₫ – 31.800.000₫', soldOut: false });
  });

  it('C836 hiển thị đủ khoảng trước khi chọn và đúng giá sau khi chọn cỡ', () => {
    const range = '28.900.000₫ – 31.800.000₫';
    expect(mapProductCard(p)).toMatchObject({ price: range, canBuyDirect: true, soldOut: false });
    expect(detail(p)).toContain(range);
    expect(displayPrice(p, p.variants[1])).toMatchObject({ now: 31_800_000, price: '31.800.000₫' });
    expect(isSoldOut(p, p.variants[0])).toBe(true);
    expect(isSoldOut(p, p.variants[1])).toBe(false);
  });

  it('cỡ được chọn thay dòng số đo, không lấy số đo cỡ khác khi thiếu', () => {
    const specs = [{ label: 'Kích thước', value: 'D205 x R165/185 x C105 cm' }];
    const show = (variant: ProductDetailView['variants'][number]) =>
      renderToStaticMarkup(React.createElement(ProductSpecs, { p, variant, specs }));
    expect(show(p.variants[0])).toContain('205 × 165 × 105 cm');
    expect(show(p.variants[1])).toContain('205 × 185 × 105 cm');
    expect(show(p.variants[1])).toContain('m²');
    expect(show({ ...p.variants[1], widthCm: undefined })).toContain('205 × – × 105 cm');
    expect(show({ code: 'C836-18', size: '1m8', inStock: true })).not.toContain('165/185');
  });

  it('giá cố định mua được, hết hàng không còn nhãn có sẵn', () => {
    const fixed = { ...p, variants: [], stock: 1, salePrice: 27_000_000 };
    expect(detail(fixed)).toContain('Mua ngay');
    expect(mapProductCard(fixed)).toMatchObject({ oldPrice: '28.900.000₫', price: '27.000.000₫' });
    const empty = { ...fixed, stock: 0, inStockAny: true };
    expect(mapProductCard(empty)?.soldOut).toBe(true);
    expect(detail(empty)).not.toContain('Có sẵn tại showroom');
    expect(productJsonLd(empty).offers?.availability).toContain('OutOfStock');
  });

  it('C819 vẫn đặt làm được khi mọi màu hết tồn', () => {
    const custom = { ...p, code: 'C819', availability: 'made-to-order', status: 'Nhận đặt làm' as const,
      variants: [{ code: 'C819-CD', color: 'Cam đỏ', inStock: false, stock: 0 }] };
    expect(mapProductCard(custom)).toMatchObject({ canBuyDirect: false, soldOut: false });
    const html = detail(custom);
    expect(html).toContain('Đặt làm theo yêu cầu');
    expect(html).toContain('50%');
    expect(html).not.toMatch(/Hết hàng|Thêm vào giỏ|Mua ngay/);
  });

  it('liên hệ ẩn giá cũ kể cả biến thể, khoảng nhập tay nhận báo giá', () => {
    const contact = { ...p, priceType: 'contact' as const };
    expect(mapProductCard(contact)?.price).toBeUndefined();
    expect(productJsonLd(contact).offers).toBeUndefined();
    expect(detail(contact, 'en')).toContain('Request a quote');
    expect(detail(contact)).toContain('Liên hệ tư vấn');
    const range = { ...p, priceType: 'range' as const, priceFrom: 10, priceTo: 30, variants: [] };
    expect(mapProductCard(range)).toMatchObject({ price: '10₫ – 30₫', canBuyDirect: false });
    expect(detail(range)).toMatch(/<a [^>]*href="https:\/\/zalo\.me\/0900000000"[^>]*>Nhận báo giá<\/a>/);
    expect(detail({ ...range, availability: 'made-to-order' })).toMatch(/<a [^>]*href="https:\/\/zalo\.me\/0900000000"[^>]*>Đặt làm theo yêu cầu<\/a>/);
    expect(detail(range)).not.toContain('Thêm vào giỏ');
  });
});

describe('Lead báo giá', () => {
  const request = (variantCode: string) => POST(new Request('https://example.com/api/booking', {
    method: 'POST', body: JSON.stringify({ type: 'quote', locale: 'en', name: 'An', phone: '0901234567', productId: '42', product: 'Sai', variantCode, message: 'Blue' }),
  }));
  it('gắn quan hệ và mã từ CMS, không tạo lịch', async () => {
    find.mockResolvedValueOnce({ docs: [{ ...p, id: 42 }] });
    expect((await request('C836-18')).status).toBe(200);
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0]).toMatchObject({ collection: 'leads', data: {
      type: 'quote', language: 'en', product: 42, productText: 'Giường · C836 · C836-18 · 1m8', message: 'Blue',
    } });
  });
  it('từ chối mã biến thể không thuộc sản phẩm', async () => {
    create.mockClear();
    find.mockResolvedValueOnce({ docs: [p] });
    expect((await request('C819-CD')).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
});
