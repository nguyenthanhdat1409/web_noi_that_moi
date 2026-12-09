import { describe, expect, it } from 'vitest';
import { buildSearchText, computeDerived } from './derived';

describe('computeDerived', () => {
  it('sản phẩm không biến thể: giá KM, tồn kho', () => {
    expect(computeDerived({ price: 10_000_000, salePrice: 8_000_000, stock: 2 })).toEqual({ priceMin: 8_000_000, priceMax: 8_000_000, hasPrice: true, inStockAny: true, isNew: false, onSale: true });
    expect(computeDerived({ price: 10_000_000, stock: 0 }).inStockAny).toBe(false);
    expect(computeDerived({}).hasPrice).toBe(false);
    expect(computeDerived({}).inStockAny).toBe(true); // không theo dõi tồn kho = còn bán
  });

  it('biến thể: khoảng giá, kế thừa giá sản phẩm, còn hàng nếu một biến thể bán được', () => {
    const d = computeDerived({
      price: 20_000_000,
      variants: [
        { price: 18_000_000, inStock: false },
        { salePrice: 15_000_000, stock: 0 },
        { stock: 3 },
      ],
    });
    expect(d).toEqual({ priceMin: 15_000_000, priceMax: 20_000_000, hasPrice: true, inStockAny: true, isNew: false, onSale: true });
    // Nhãn "Mới về" / không có giá KM.
    expect(computeDerived({ availability: 'new', price: 1 })).toMatchObject({ isNew: true, onSale: false });
    expect(computeDerived({ variants: [{ inStock: false }, { stock: 0 }] }).inStockAny).toBe(false);
  });
});

describe('buildSearchText', () => {
  it('không dấu, không trùng từ, có nhãn chất liệu VI/EN', () => {
    const s = buildSearchText({ names: ['Bàn ăn chân xéo', 'Dining table'], codes: ['C852', 'C852-16'], categoryTitles: ['Bàn ăn'], materials: ['go-cam-xe'] });
    expect(s).toBe(' ban an chan xeo dining table c852 16 go cam xe burmese ironwood 852');
  });
});
