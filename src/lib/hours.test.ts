import { describe, expect, it } from 'vitest';
import { hoursLines } from './hours';
describe('hoursLines (bug sheet STT 27)', () => {
  it('mỗi nhóm ngày một dòng', () => {
    expect(hoursLines('Thứ 2 – Thứ 7: 9:00 – 19:00 · Chủ nhật: 9:00 – 18:00')).toEqual(['Thứ 2 – Thứ 7: 9:00 – 19:00', 'Chủ nhật: 9:00 – 18:00']);
    expect(hoursLines('Mở cửa 9:00 – 19:00')).toEqual(['Mở cửa 9:00 – 19:00']);
  });
});
import { compactHours } from './hours';
describe('compactHours (footer, bug sheet STT 46/51)', () => {
  it('rút gọn thứ / chủ nhật và khoảng giờ', () => {
    expect(compactHours('Thứ 2 – Thứ 7: 9:00 – 19:00 · Chủ nhật: 9:00 – 18:00')).toBe('T2–T7 9:00–19:00 · CN 9:00–18:00');
    expect(compactHours('Mon – Sat: 9:00 – 19:00 · Sun: 9:00 – 18:00')).toBe('Mon–Sat 9:00–19:00 · Sun 9:00–18:00');
  });
});
