import { describe, expect, it } from 'vitest';
import { formatMoneyInput, parseMoney } from './moneyInput';

describe('ô nhập khoảng giá', () => {
  it('chấm phần nghìn ngay khi gõ, bỏ ký tự lạ và số 0 thừa', () => {
    expect(['1', '1500', '15000000', '15.000.0000', '0015', '12 triệu', '', 'abc'].map((s) => formatMoneyInput(s).text)).toEqual([
      '1', '1.500', '15.000.000', '150.000.000', '15', '12', '', '',
    ]);
  });

  it('giữ vị trí con trỏ khi sửa giữa số', () => {
    expect(formatMoneyInput('195.000.000', 2)).toEqual({ text: '195.000.000', caret: 2 });
    expect(formatMoneyInput('1.2500.000', 4)).toEqual({ text: '12.500.000', caret: 4 });
    expect(formatMoneyInput('1500', 4).caret).toBe(5);
  });

  it('đọc lại thành số', () => {
    expect(parseMoney('15.000.000')).toBe(15_000_000);
    expect(parseMoney('0')).toBeUndefined();
    expect(parseMoney('')).toBeUndefined();
  });
});
