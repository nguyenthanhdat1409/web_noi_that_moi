import { describe, expect, it } from 'vitest';
import { roomSpans } from './home';

describe('roomSpans (lưới "Chọn theo phòng", 6 cột)', () => {
  it('5 phòng: hàng 1 hai ô lớn, hàng 2 ba ô', () => expect(roomSpans(5)).toEqual([3, 3, 2, 2, 2]));
  it('mọi số phòng đều lấp kín từng hàng', () => {
    for (let n = 1; n <= 12; n++) {
      const spans = roomSpans(n);
      expect(spans).toHaveLength(n);
      let row = 0;
      for (const sp of spans) row = (row + sp) % 6;
      expect(row).toBe(0);
    }
  });
});
