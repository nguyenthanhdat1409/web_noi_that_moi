import { describe, expect, it } from 'vitest';
import { fixShopFacts, fixShopFactsDeep } from './shopFacts';

describe('fixShopFacts', () => {
  it('địa chỉ cũ → địa chỉ chuẩn (VI/EN)', () => {
    expect(fixShopFacts('Showroom tại 67 Xuân Thủy, Thảo Điền, Quận 2.')).toBe('Showroom tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.');
    expect(fixShopFacts('tại 67 Xuân Thủy, Thảo Điền, Quận 2 TP.HCM. Giường')).toBe('tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM. Giường');
    expect(fixShopFacts('67 Xuân Thủy, Phường An Khánh, Thảo Điền, Quận 2, TP. Hồ Chí Minh')).toBe('67 Xuân Thuỷ, Phường An Khánh, TP.HCM');
    expect(fixShopFacts('67 Xuân Thủy, Thảo Điền, Q.2')).toBe('67 Xuân Thuỷ, Phường An Khánh, TP.HCM');
    expect(fixShopFacts('at 67 Xuan Thuy, Thao Dien, District 2.')).toBe('at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.');
  });
  it('"67 Xuân Thủy" đứng một mình / tên đường chỉ sửa chính tả', () => {
    expect(fixShopFacts('Xem tận tay ở 67 Xuân Thủy')).toBe('Xem tận tay ở 67 Xuân Thuỷ');
    expect(fixShopFacts('Đỗ xe dọc Xuân Thủy')).toBe('Đỗ xe dọc Xuân Thuỷ');
  });
  it('năm 2016 → 2005, không đụng số khác', () => {
    expect(fixShopFacts('© 2016 – {year} · Thảo Điền, từ 2016.')).toBe('© 2005 – {year} · Thảo Điền, từ 2005.');
    expect(fixShopFacts('mã C20160, giá 120160đ')).toBe('mã C20160, giá 120160đ');
  });
  it('fixShopFactsDeep: đổi chuỗi lồng nhau, giữ id/blockType/href', () => {
    const { value, changed } = fixShopFactsDeep({ id: 'x2016', layout: [{ blockType: 'hero', kicker: 'từ 2016', href: '/a-2016' }] });
    expect(value).toEqual({ id: 'x2016', layout: [{ blockType: 'hero', kicker: 'từ 2005', href: '/a-2016' }] });
    expect(changed).toBe(1);
  });
});
