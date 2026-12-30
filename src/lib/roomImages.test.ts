import { describe, expect, it, vi } from 'vitest';

vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('payload', () => ({ getPayload: vi.fn() }));

import { mapNavigation, mapShowroomImage } from './cms';
import { focalPosition, localizeRoomImages, roomImagesFor, safeImageUrl } from './roomImages';
import { roomImageField } from './roomImageFields';

const media = (name: string) => ({ url: `/media/${name}`, sizes: { thumbnail: { url: `/media/t-${name}` }, card: { url: `/media/c-${name}` }, large: { url: `/media/l-${name}` } } });
const nav = {
  megaMenu: [
    { title: 'Phòng khách', href: '/phong-khach', image: media('old-khach.webp'), items: [] },
    { title: 'Phòng thờ', href: '/phong-tho', image: media('old-tho.webp'), items: [] },
  ],
};

describe('ảnh loại phòng', () => {
  it('nhận ra đủ 6 khối theo đường dẫn, có hay không "/" cuối', () => {
    expect(['/phong-khach', '/phong-ngu', '/phong-an', '/phong-lam-viec/', '/decor', '/thuong-hieu/men-goi-nhung'].map(roomImageField)).toEqual([
      'phongKhach', 'phongNgu', 'phongAn', 'phongLamViec', 'phongTho', 'menGoiNhung',
    ]);
    expect(roomImageField('/phong-tho')).toBe('phongTho');
    expect(roomImageField('/san-pham')).toBeUndefined();
  });

  it('lấy ảnh từ global Ảnh loại phòng; ô trống ở đó = ô trống trên web', () => {
    const { mega } = mapNavigation(nav, { phongKhach: media('moi.webp'), phongTho: null });
    expect(mega[0].imgLarge).toContain('moi.webp');
    expect(mega[1].img).toBeFalsy();
  });

  it('ảnh theo ngôn ngữ: field gốc = tiếng Anh, field Vi = tiếng Việt, không trộn hai bộ (STT 149)', () => {
    const doc = { phongKhach: media('en'), phongKhachCard: media('en-card'), phongKhachVi: media('vi'), phongAn: media('an-en') };
    const tile = (href: string, locale: 'vi' | 'en') => roomImagesFor(localizeRoomImages(doc, locale), href).tile?.src;
    expect(tile('/phong-khach', 'en')).toBe('/media/c-en-card');
    expect(tile('/phong-khach', 'vi')).toBe('/media/c-vi');
    expect(tile('/phong-an', 'vi')).toBe('/media/c-an-en');
    expect(localizeRoomImages(null, 'vi')).toBeNull();
  });

  it('không đọc được global → dùng ảnh cũ trong Menu điều hướng', () => {
    const { mega } = mapNavigation(nav, null);
    expect(mega[0].imgCard).toContain('old-khach.webp');
    expect(mega[1].imgCard).toContain('old-tho.webp');
  });
});


describe('responsive room and showroom media', () => {
  const doc = {
    phongTho: { ...media('cover'), width: 754, height: 1006, focalX: 0, focalY: 15 },
    phongThoCard: { ...media('tile'), focalX: 100, focalY: 10 },
    phongThoMobile: { ...media('phone'), width: 1200, height: 900 },
  };

  it('maps independent covers, tile, menu thumbnail and focus including zero', () => {
    const images = roomImagesFor(doc, '/phong-tho/');
    expect(images.desktop).toMatchObject({ src: '/media/l-cover', portrait: true, position: '0% 15%' });
    expect(images.mobile).toMatchObject({ src: '/media/l-phone', portrait: false });
    expect(images.tile).toMatchObject({ src: '/media/c-tile', position: '100% 10%' });
    expect(mapNavigation(nav, doc).mega[1]).toMatchObject({ img: '/media/t-tile', imgCard: '/media/c-tile', imgLarge: '/media/l-cover' });
    expect(focalPosition(888, -1)).toBe('100% 0%');
  });

  it('falls back to the same room for missing, unpopulated or video uploads', () => {
    const images = roomImagesFor({ ...doc, phongThoCard: 15, phongThoMobile: { url: '/clip', mimeType: 'video/mp4' } }, '/phong-tho');
    expect(images.mobile).toEqual(images.desktop);
    expect(images.tile?.src).toBe('/media/c-cover');
    expect(roomImagesFor(doc, '/phong-ngu').desktop).toBeUndefined();
    expect(roomImagesFor({ phongTho: { url: '/sq', width: 1400, height: 1400 } }, '/phong-tho').desktop?.square).toBe(true);
  });

  it('falls back from bad showroom derivatives and rejects unpopulated IDs', () => {
    expect(mapShowroomImage(null)).toBeUndefined();
    expect(mapShowroomImage({ showroomImage: 5 })).toBeUndefined();
    expect(mapShowroomImage({ showroomImage: { ...media('room'), sizes: { large: { url: 'null' } } } })?.src).toBe('/media/room');
    expect(mapShowroomImage({ showroomImage: media('room') })).toMatchObject({ src: '/media/l-room', original: '/media/room' });
  });

  it('accepts only usable remote and local paths and normalizes Payload media URLs', () => {
    for (const url of [null, undefined, 1, '', '//cdn', 'javascript:alert(1)', '/undefined', 'https://', '/\\bad', 'https://u:p@cdn/img']) {
      expect(safeImageUrl(url)).toBe('');
    }
    expect(safeImageUrl('https://cdn.example/image.png')).toBe('https://cdn.example/image.png');
    expect(safeImageUrl('https://cms.example/api/media/file/a.webp?v=12')).toBe('/api/media/file/a.webp?v=12');
  });
});
