import { describe, expect, it } from 'vitest';
import { stripQuery } from './speedInsights';

describe('Speed Insights', () => {
  it('bỏ query và hash (mã đơn, từ khoá tìm kiếm) trước khi gửi số liệu', () => {
    const event = { type: 'vital' as const, url: 'https://shop.example/dat-hang-thanh-cong?ma=LF-261229-AB12#x', route: '/[lang]/dat-hang-thanh-cong' };
    expect(stripQuery(event)).toEqual({ ...event, url: 'https://shop.example/dat-hang-thanh-cong' });
  });
});
