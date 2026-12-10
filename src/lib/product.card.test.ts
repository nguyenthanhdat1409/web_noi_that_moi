import { describe, expect, it } from 'vitest';
import { dimsText, discountPct } from './product';

describe('thẻ sản phẩm (bug sheet STT 46)', () => {
  it('discountPct: % giảm làm tròn, bỏ trường hợp lạ', () => {
    expect(discountPct(7_800_000, 8_900_000)).toBe(12);
    expect(discountPct(100, 100)).toBeUndefined();
    expect(discountPct(100, undefined)).toBeUndefined();
    expect(discountPct(0, 100)).toBeUndefined();
  });
  it('dimsText: "D × R × C cm", bỏ số thiếu', () => {
    expect(dimsText(200, 90, 75)).toBe('200 × 90 × 75 cm');
    expect(dimsText(120, null, 45.5)).toBe('120 × 45.5 cm');
    expect(dimsText(null, undefined, 0)).toBeUndefined();
  });
});
