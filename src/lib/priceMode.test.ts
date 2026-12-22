import { it, expect } from 'vitest';
import { priceMode, priceBounds, validateProductPrice, canBuyDirect } from './priceMode';
import { priceLines } from './cart/pricing';
import { computeDerived } from './catalog/derived';
it('legacy giá, liên hệ và biến thể', () => {
  expect(priceMode({})).toBe('contact');
  expect(priceMode({ price: 123 })).toBe('fixed');
  const bed = { price: 28900000, variants: [{ price: 28900000 }, { price: 31800000 }] };
  expect(priceMode(bed)).toBe('range');
  expect(priceBounds(bed)).toEqual({ min: 28900000, max: 31800000 });
  expect(canBuyDirect(bed)).toBe(true);
  expect(priceBounds({ ...bed, priceType: 'contact' })).toEqual({});
});
it.each([0, -1, 100, 101])('chặn giá KM %s', (salePrice) => {
  expect(validateProductPrice({ price: 100, salePrice })).toMatch(/khuyến mãi/);
  expect(validateProductPrice({ variants: [{ price: 100, salePrice }] })).toMatch(/khuyến mãi/);
  expect(computeDerived({ price: 100, salePrice }).onSale).toBe(false);
});
it.each([{ priceType: 'contact' }, { priceType: 'range', priceFrom: 100, priceTo: 200 }, { availability: 'made-to-order' }])(
  'giỏ hàng cũ phải báo giá %o',
  (fields) => {
    const p = { id: '1', slug: 'ghe', name: 'Ghế', code: 'G', price: 200, variants: [], ...fields };
    const [line] = priceLines([{ productId: '1', qty: 1 }], new Map([['1', p]]));
    expect(line.error).toBe('no-price');
    expect(line.lineTotal).toBe(0);
  },
);
