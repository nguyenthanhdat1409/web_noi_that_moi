import { withPayload } from '@payloadcms/next/withPayload';

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // Ảnh gốc trong CMS rộng tối đa 1600px (size "large") → bỏ 2048/3840: ít biến thể hơn = trúng cache nhiều hơn,
    // ít lượt tối ưu ảnh hơn (giới hạn của gói Vercel), điện thoại 3x không tải ảnh 3840px vô ích.
    deviceSizes: [640, 750, 828, 1080, 1200, 1600, 1920],
    // Ảnh đã tối ưu giữ 7 ngày thay vì 60 giây (mặc định) → không phải nén AVIF lại liên tục (lần đầu ~1–1,5 giây).
    minimumCacheTTL: 604800,
  },
  poweredByHeader: false,
  // Docker: build gọn (server.js + node_modules tối thiểu). Netlify/Vercel không cần.
  ...(process.env.NEXT_OUTPUT_STANDALONE === '1' ? { output: 'standalone' } : {}),
  // App có 2 root layout ((frontend) và (payload)) → dùng src/app/global-not-found.tsx cho URL không tồn tại.
  experimental: { globalNotFound: true },
  // File .md trong src/content (vd. trang /wiki) import thẳng thành chuỗi.
  webpack: (config) => {
    config.module.rules.push({ test: /\.md$/, type: 'asset/source' });
    return config;
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
