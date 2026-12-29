import path from 'path';
import { fileURLToPath } from 'url';
import type { CollectionConfig } from 'payload';
import { anyone, isAdmin, isLoggedIn } from '../access';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';
import { relativeFileUrlsForOtherHosts } from '../hooks/mediaUrls';

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: { vi: 'Tệp media', en: 'Media' },
    plural: { vi: 'Thư viện media', en: 'Media' },
  },
  admin: {
    group: { vi: 'Sản phẩm', en: 'Catalog' },
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'mimeType', 'updatedAt'],
  },
  access: {
    read: anyone,
    create: isLoggedIn,
    update: isLoggedIn,
    delete: isAdmin,
  },
  upload: {
    // MEDIA_DIR: đặt khi chạy trong Docker (bản standalone không giữ cấu trúc thư mục src).
    staticDir: process.env.MEDIA_DIR || path.resolve(dirname, '../../../media'),
    mimeTypes: ['image/*', 'video/mp4', 'video/webm'],
    crop: true,
    focalPoint: true,
    adminThumbnail: 'thumbnail',
    // Cho CDN của Vercel giữ file ảnh: không phải gọi function + R2 ở mỗi lượt xem (trước đây max-age=0, luôn MISS).
    // Trình duyệt giữ 1 ngày; CDN giữ 7 ngày rồi làm mới ở nền (stale-while-revalidate) → luôn trả nhanh.
    // Cắt ảnh / đổi tiêu điểm giữ nguyên tên file: website gắn ?v=<lần cập nhật> vào URL nên bản mới hiện ngay (src/lib/mediaVersion.ts).
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000');
      return headers;
    },
    imageSizes: [
      { name: 'thumbnail', width: 400, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'card', width: 800, formatOptions: { format: 'webp', options: { quality: 82 } } },
      { name: 'large', width: 1600, formatOptions: { format: 'webp', options: { quality: 85 } } },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      localized: true,
      required: true,
      label: { vi: 'Mô tả ảnh (alt)', en: 'Alt text' },
    },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    afterDelete: [auditAfterDelete],
    afterRead: [relativeFileUrlsForOtherHosts],
  },
};
