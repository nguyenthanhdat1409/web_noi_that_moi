import path from 'node:path';
import { withPayload } from '@payloadcms/next/withPayload';
import { dedupeLexicalCss } from './scripts/dedupe-lexical-css.mjs';

// CSS của trình soạn thảo Lexical đã bỏ phần trùng với Payload UI (xem scripts/dedupe-lexical-css.mjs).
const lexicalCss = dedupeLexicalCss(path.resolve('node_modules/.cache/lf'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Dùng trực tiếp các bản ảnh của CMS để tránh phụ thuộc vào hạn mức Image Optimization của Vercel.
    unoptimized: true,
  },
  poweredByHeader: false,
  // Docker: build gọn (server.js + node_modules tối thiểu). Netlify/Vercel không cần.
  ...(process.env.NEXT_OUTPUT_STANDALONE === '1' ? { output: 'standalone' } : {}),
  // App có 2 root layout ((frontend) và (payload)) → dùng src/app/global-not-found.tsx cho URL không tồn tại.
  experimental: { globalNotFound: true },
  // File .md trong src/content (vd. trang /wiki) import thẳng thành chuỗi.
  webpack: (config, { webpack }) => {
    config.module.rules.push({ test: /\.md$/, type: 'asset/source' });
    if (lexicalCss) {
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/@payloadcms[\\/]richtext-lexical[\\/]dist[\\/].*bundled\.css$/, (res) => {
          // Khớp sau khi resolve (đường dẫn tuyệt đối của bundled.css) → đổi sang file đã lọc.
          if (res.createData?.resource) res.createData.resource = lexicalCss;
          else res.request = lexicalCss;
        }),
      );
    }
    return config;
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
