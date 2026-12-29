/**
 * Cấu hình next/image.
 * Mặc định: phục vụ thẳng các bản ảnh của CMS (qua CDN), không dùng Image Optimization của Vercel –
 * gói Hobby hết hạn mức sẽ trả lỗi 402 và mất ảnh.
 * IMAGE_OPTIMIZATION=true (chỉ bật khi team Vercel đang ở gói Pro): nén AVIF/WebP theo cỡ màn hình, tính phí theo mức dùng.
 * Đọc lúc build → đổi biến xong phải Redeploy.
 * @param {Record<string, string | undefined>} env
 * @returns {NonNullable<import('next').NextConfig['images']>}
 */
export function imagesConfig(env) {
  if (env.IMAGE_OPTIMIZATION !== 'true') return { unoptimized: true };
  return {
    formats: ['image/avif', 'image/webp'],
    // Ảnh gốc trong CMS rộng tối đa 1600px (size "large") → bỏ 2048/3840: ít biến thể hơn, ít lượt tính phí hơn.
    deviceSizes: [640, 750, 828, 1080, 1200, 1600, 1920],
    // 31 ngày: URL ảnh có ?v=<lần cập nhật> (src/lib/mediaVersion.ts) nên ảnh sửa luôn có URL mới.
    minimumCacheTTL: 2678400,
  };
}
