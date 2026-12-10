import { describe, expect, it, vi } from 'vitest';
vi.mock('gsap', () => ({ gsap: { registerPlugin: () => {} } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }));
import { shortLead } from './HeroAnimated';

describe('shortLead (hero điện thoại, bug sheet STT 32)', () => {
  it('lấy câu đầu, cắt trước dấu gạch', () => {
    expect(shortLead('Gỗ trầm màu, tay nắm đồng, đường chạm mềm – làm ra để sống cùng bạn nhiều năm. Showroom tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.'))
      .toBe('Gỗ trầm màu, tay nắm đồng, đường chạm mềm.');
  });
  it('câu ngắn giữ nguyên', () => {
    expect(shortLead('Nội thất gỗ tự nhiên.')).toBe('Nội thất gỗ tự nhiên.');
  });
});
