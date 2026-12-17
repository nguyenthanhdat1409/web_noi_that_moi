import { describe, expect, it, vi } from 'vitest';

vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('payload', () => ({ getPayload: vi.fn() }));

import { mapNavigation } from './cms';
import { roomImageField } from './roomImageFields';

const media = (name: string) => ({ url: `/media/${name}`, sizes: { thumbnail: { url: `/media/t-${name}` }, card: { url: `/media/c-${name}` }, large: { url: `/media/l-${name}` } } });
const nav = {
  megaMenu: [
    { title: 'Phòng khách', href: '/phong-khach', image: media('old-khach.webp'), items: [] },
    { title: 'Phòng thờ', href: '/phong-tho', image: media('old-tho.webp'), items: [] },
  ],
};

describe('ảnh loại phòng', () => {
  it('nhận ra đủ 5 phòng theo đường dẫn, có hay không "/" cuối', () => {
    expect(['/phong-khach', '/phong-ngu', '/phong-an', '/phong-lam-viec/', '/phong-tho'].map(roomImageField)).toEqual([
      'phongKhach', 'phongNgu', 'phongAn', 'phongLamViec', 'phongTho',
    ]);
    expect(roomImageField('/san-pham')).toBeUndefined();
  });

  it('lấy ảnh từ global Ảnh loại phòng; ô trống ở đó = ô trống trên web', () => {
    const { mega } = mapNavigation(nav, { phongKhach: media('moi.webp'), phongTho: null });
    expect(mega[0].imgLarge).toContain('moi.webp');
    expect(mega[1].img).toBeFalsy();
  });

  it('không đọc được global → dùng ảnh cũ trong Menu điều hướng', () => {
    const { mega } = mapNavigation(nav, null);
    expect(mega[0].imgCard).toContain('old-khach.webp');
    expect(mega[1].imgCard).toContain('old-tho.webp');
  });
});
