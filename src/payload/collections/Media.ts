import path from 'path';
import { fileURLToPath } from 'url';
import type { CollectionConfig } from 'payload';
import { anyone, isAdmin, isLoggedIn } from '../access';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';

const filename = fileURLToPath(import.meta.url);

type ThumbDoc = { filename?: unknown; mimeType?: unknown; prefix?: unknown; sizes?: { thumbnail?: { filename?: unknown } | null } | null };

export function mediaThumbnailPath(doc: ThumbDoc): string | null {
  if (typeof doc?.mimeType !== 'string' || !doc.mimeType.startsWith('image/')) return null;
  const thumb = doc.sizes?.thumbnail?.filename;
  const name = typeof thumb === 'string' && thumb ? thumb : typeof doc.filename === 'string' ? doc.filename : null;
  if (!name) return null;
  const prefix = typeof doc.prefix === 'string' && doc.prefix ? `?prefix=${encodeURIComponent(doc.prefix)}` : '';
  return `/api/media/file/${encodeURIComponent(name)}${prefix}`;
}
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
    focalPoint: true,
    // Ảnh thu nhỏ trong admin: đường dẫn tương đối cùng domain với trang admin
    // (không phụ thuộc NEXT_PUBLIC_SERVER_URL), ưu tiên bản 400px, rồi tới ảnh gốc.
    adminThumbnail: ({ doc }) => mediaThumbnailPath(doc),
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
  },
};
