import { describe, expect, it } from 'vitest';
import { LEGACY_MAPS_URL, mapsLinks } from './maps';

const site = { name: "Linh's Furniture", address: '67 Xuân Thủy, Phường An Khánh, TP.HCM' };

describe('mapsLinks', () => {
  it('tạo link tìm / chỉ đường / nhúng từ tên + địa chỉ', () => {
    const l = mapsLinks(site);
    const q = encodeURIComponent("Linh's Furniture, 67 Xuân Thủy, Phường An Khánh, TP.HCM");
    expect(l.directions).toBe(`https://www.google.com/maps/dir/?api=1&destination=${q}`);
    expect(l.place).toBe(`https://www.google.com/maps/search/?api=1&query=${q}`);
    expect(l.embed).toBe(`https://www.google.com/maps?q=${q}&hl=vi&z=17&output=embed`);
    expect(mapsLinks(site, 'en').embed).toContain('&hl=en&');
  });
  it('link cũ theo toạ độ bị bỏ qua; link admin tự dán thì giữ cho "Mở trong Maps"', () => {
    expect(mapsLinks({ ...site, maps: LEGACY_MAPS_URL }).place).toContain('/maps/search/');
    expect(mapsLinks({ ...site, maps: 'https://maps.app.goo.gl/abc' }).place).toBe('https://maps.app.goo.gl/abc');
    expect(mapsLinks({ ...site, maps: 'https://maps.app.goo.gl/abc' }).directions).toContain('/maps/dir/');
  });
});
