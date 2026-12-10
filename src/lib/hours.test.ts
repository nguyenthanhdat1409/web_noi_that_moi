import { describe, expect, it } from 'vitest';
import { hoursLines } from './hours';
describe('hoursLines (bug sheet STT 27)', () => {
  it('mỗi nhóm ngày một dòng', () => {
    expect(hoursLines('Thứ 2 – Thứ 7: 9:00 – 19:00 · Chủ nhật: 9:00 – 18:00')).toEqual(['Thứ 2 – Thứ 7: 9:00 – 19:00', 'Chủ nhật: 9:00 – 18:00']);
    expect(hoursLines('Mở cửa 9:00 – 19:00')).toEqual(['Mở cửa 9:00 – 19:00']);
  });
});
