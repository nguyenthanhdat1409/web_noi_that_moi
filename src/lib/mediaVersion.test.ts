import { describe, expect, it } from 'vitest';
import { mediaUrl } from './cms';
import { versionedMediaUrl } from './mediaVersion';
import { slotImage } from './roomImages';

const T1 = '2026-12-29T02:00:00.000Z';
const T2 = '2026-12-29T03:00:00.000Z';
const media = (updatedAt?: string) => ({
  url: '/api/media/file/tu.webp',
  sizes: { card: { url: 'https://old.example/api/media/file/tu-800x600.webp' } },
  updatedAt,
});

describe('URL ảnh có phiên bản', () => {
  it('đổi URL khi ảnh được sửa mà vẫn giữ tên file', () => {
    expect(mediaUrl(media(T1))).toBe(`/api/media/file/tu-800x600.webp?v=${Date.parse(T1)}`);
    expect(mediaUrl(media(T2))).not.toBe(mediaUrl(media(T1)));
  });
  it('áp dụng cho cả ảnh thẻ sản phẩm và ảnh phòng', () => {
    const slot = slotImage(media(T1), 'card');
    expect(slot?.src).toBe(`/api/media/file/tu-800x600.webp?v=${Date.parse(T1)}`);
    expect(slot?.original).toBe(`/api/media/file/tu.webp?v=${Date.parse(T1)}`);
  });
  it('giữ query sẵn có, nối bằng &', () => {
    expect(versionedMediaUrl('/api/media/file/a.webp?prefix=x', T1)).toBe(`/api/media/file/a.webp?prefix=x&v=${Date.parse(T1)}`);
  });
  it('không đụng tới ảnh ngoài CMS, ảnh thiếu hoặc sai ngày cập nhật', () => {
    expect(versionedMediaUrl('/images/hero.webp', T1)).toBe('/images/hero.webp');
    expect(versionedMediaUrl('https://cdn.example/a.webp', T1)).toBe('https://cdn.example/a.webp');
    expect(versionedMediaUrl('/api/media/file/a.webp', undefined)).toBe('/api/media/file/a.webp');
    expect(versionedMediaUrl('/api/media/file/a.webp', 'sai')).toBe('/api/media/file/a.webp');
    expect(versionedMediaUrl('', T1)).toBe('');
  });
});
