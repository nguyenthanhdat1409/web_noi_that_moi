import { describe, expect, it } from 'vitest';
import { imagesConfig } from '../../scripts/images-config.mjs';

describe('Cấu hình next/image', () => {
  it('mặc định phục vụ thẳng ảnh CMS, không dùng hạn mức Image Optimization', () => {
    expect(imagesConfig({})).toEqual({ unoptimized: true });
    expect(imagesConfig({ IMAGE_OPTIMIZATION: '' })).toEqual({ unoptimized: true });
    expect(imagesConfig({ IMAGE_OPTIMIZATION: 'false' })).toEqual({ unoptimized: true });
  });
  it('bật tối ưu ảnh khi IMAGE_OPTIMIZATION=true, giữ bản đã nén 31 ngày', () => {
    const config = imagesConfig({ IMAGE_OPTIMIZATION: 'true' });
    expect(config.unoptimized).toBeUndefined();
    expect(config.formats).toEqual(['image/avif', 'image/webp']);
    expect(config.minimumCacheTTL).toBe(31 * 24 * 60 * 60);
    expect(Math.max(...config.deviceSizes!)).toBeLessThanOrEqual(1920);
  });
});
