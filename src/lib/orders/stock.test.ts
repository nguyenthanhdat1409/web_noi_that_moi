import { describe, expect, it } from 'vitest';
import { applyToLedger, desiredHold, parseLedger, stockChanges } from './stock';

const items = [
  { product: 1, quantity: 2 },
  { product: { id: 2 }, variantCode: 'C1-NAU', quantity: 1 },
  { product: 1, quantity: 1 }, // cùng sản phẩm → cộng dồn
];

describe('desiredHold', () => {
  it('gộp theo sản phẩm + biến thể; đơn huỷ không giữ hàng', () => {
    const d = desiredHold(items, 'new');
    expect([...d.values()]).toEqual([
      { productId: 1, variantCode: null, qty: 3 },
      { productId: 2, variantCode: 'C1-NAU', qty: 1 },
    ]);
    expect(desiredHold(items, 'cancelled').size).toBe(0);
  });
});

describe('stockChanges + applyToLedger', () => {
  it('đơn mới (sổ rỗng) → trừ toàn bộ', () => {
    expect(stockChanges([], desiredHold(items, 'new'))).toEqual([
      { productId: 1, variantCode: null, delta: 3 },
      { productId: 2, variantCode: 'C1-NAU', delta: 1 },
    ]);
  });
  it('huỷ đơn → hoàn đúng phần đã trừ', () => {
    const ledger = [{ productId: 1, variantCode: null, qty: 3 }];
    expect(stockChanges(ledger, desiredHold(items, 'cancelled'))).toEqual([{ productId: 1, variantCode: null, delta: -3 }]);
  });
  it('đơn cũ chưa từng trừ kho (sổ rỗng) → huỷ không hoàn gì', () => {
    expect(stockChanges([], desiredHold(items, 'cancelled'))).toEqual([]);
  });
  it('sửa số lượng: hoàn trước, trừ sau', () => {
    const ledger = [{ productId: 1, variantCode: null, qty: 3 }, { productId: 2, variantCode: 'C1-NAU', qty: 1 }];
    const next = desiredHold([{ product: 1, quantity: 1 }, { product: 2, variantCode: 'C1-NAU', quantity: 4 }], 'processing');
    expect(stockChanges(ledger, next)).toEqual([
      { productId: 1, variantCode: null, delta: -2 },
      { productId: 2, variantCode: 'C1-NAU', delta: 3 },
    ]);
  });
  it('sổ chỉ ghi phần đã thực sự đụng vào kho', () => {
    const ledger = applyToLedger([], [{ productId: 1, variantCode: null, delta: 3 }]);
    expect(ledger).toEqual([{ productId: 1, variantCode: null, qty: 3 }]);
    expect(applyToLedger(ledger, [{ productId: 1, variantCode: null, delta: -3 }])).toEqual([]);
  });
  it('parseLedger bỏ dữ liệu hỏng', () => {
    expect(parseLedger([{ productId: '5', variantCode: '', qty: 2 }, { productId: 0, qty: 1 }, null, 'x'])).toEqual([{ productId: 5, variantCode: null, qty: 2 }]);
    expect(parseLedger(null)).toEqual([]);
  });
});
