import { describe, expect, it } from 'vitest';
import { vnTodayRange } from './notifications';

describe('vnTodayRange', () => {
  it('lấy ngày theo giờ Việt Nam (UTC+7)', () => {
    // 18:30 UTC ngày 16/12 = 01:30 sáng 17/12 giờ VN
    expect(vnTodayRange(new Date('2026-12-16T18:30:00Z'))).toEqual({ start: '2026-12-16T17:00:00.000Z', end: '2026-12-17T17:00:00.000Z' });
  });
  it('cuối ngày VN vẫn là ngày đó', () => {
    expect(vnTodayRange(new Date('2026-12-17T16:59:00Z')).start).toBe('2026-12-16T17:00:00.000Z');
  });
});
