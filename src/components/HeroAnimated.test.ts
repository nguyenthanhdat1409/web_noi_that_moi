import { describe, expect, it, vi } from 'vitest';
vi.mock('gsap', () => ({ gsap: { registerPlugin: () => {} } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }));
import { shortKicker, shortLead } from './HeroAnimated';

describe('shortLead (hero điện thoại, bug sheet STT 32)', () => {
  it('lấy câu đầu, cắt trước dấu gạch', () => {
    expect(shortLead('Gỗ trầm màu, tay nắm đồng, đường chạm mềm – làm ra để sống cùng bạn nhiều năm. Showroom tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.'))
      .toBe('Gỗ trầm màu, tay nắm đồng, đường chạm mềm.');
  });
  it('câu ngắn giữ nguyên', () => {
    expect(shortLead('Nội thất gỗ tự nhiên.')).toBe('Nội thất gỗ tự nhiên.');
  });
});

describe('shortKicker (dòng nhỏ hero điện thoại, bug sheet STT 44)', () => {
  it('giữ ý đầu + "Từ <năm>"', () => {
    expect(shortKicker('Nội thất gỗ · Phường An Khánh, TP.HCM từ 2016')).toBe('Nội thất gỗ · Từ 2016');
    expect(shortKicker('Wooden furniture · An Khanh, HCMC since 2016')).toBe('Wooden furniture · Since 2016');
  });
  it('không có năm → chỉ ý đầu; một ý → giữ nguyên', () => {
    expect(shortKicker('Nội thất gỗ · Phường An Khánh')).toBe('Nội thất gỗ');
    expect(shortKicker('Nội thất gỗ')).toBe('Nội thất gỗ');
  });
});
