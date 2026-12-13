import type { CollectionConfig } from 'payload';
import { isAdmin, publishedOrLoggedIn } from '../access';
import { pageBlocks } from '../blocks';
import { previewUrl } from '../blocks/shared';
import { seoGroup, slugField } from '../fields/slug';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';

const pagePath = (doc: Record<string, unknown> | undefined) => `/${typeof doc?.slug === 'string' ? doc.slug : ''}`;

// Trang tĩnh: giới thiệu, liên hệ, chính sách (đổi trả, bảo hành, giao hàng, thanh toán...).
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: { vi: 'Trang', en: 'Page' }, plural: { vi: 'Trang', en: 'Pages' } },
  admin: {
    group: { vi: 'Nội dung', en: 'Content' },
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', 'pageType', '_status', 'updatedAt'],
    preview: (doc, { locale }) => previewUrl(pagePath(doc), locale),
    livePreview: {
      url: ({ data, locale }) => previewUrl(pagePath(data), locale?.code),
    },
  },
  access: {
    read: publishedOrLoggedIn,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  versions: {
    // validate: mở "Tạo mới" không tự tạo bản nháp rỗng (xem Products.ts).
    drafts: { autosave: { interval: 2000 }, validate: true },
    maxPerDoc: 30,
  },
  trash: true,
  hooks: {
    afterChange: [auditAfterChange],
    afterDelete: [auditAfterDelete],
  },
  fields: [
    { name: 'title', type: 'text', localized: true, required: true, label: { vi: 'Tiêu đề', en: 'Title' } },
    slugField('title'),
    {
      name: 'pageType',
      type: 'select',
      required: true,
      defaultValue: 'page',
      label: { vi: 'Loại trang', en: 'Page type' },
      admin: { position: 'sidebar' },
      options: [
        { label: { vi: 'Trang thường', en: 'Page' }, value: 'page' },
        { label: { vi: 'Chính sách', en: 'Policy' }, value: 'policy' },
      ],
    },
    {
      name: 'policyType',
      type: 'select',
      label: { vi: 'Loại chính sách', en: 'Policy type' },
      admin: { position: 'sidebar', condition: (data) => data?.pageType === 'policy' },
      options: [
        { label: { vi: 'Đổi trả', en: 'Returns' }, value: 'returns' },
        { label: { vi: 'Bảo hành', en: 'Warranty' }, value: 'warranty' },
        { label: { vi: 'Giao hàng & lắp đặt', en: 'Shipping & installation' }, value: 'shipping' },
        { label: { vi: 'Thanh toán', en: 'Payment' }, value: 'payment' },
        { label: { vi: 'Mua hàng', en: 'Purchasing' }, value: 'purchase' },
        { label: { vi: 'Bảo mật dữ liệu', en: 'Privacy' }, value: 'privacy' },
        { label: { vi: 'Khác', en: 'Other' }, value: 'other' },
      ],
    },
    {
      name: 'layout',
      type: 'blocks',
      blocks: pageBlocks,
      label: { vi: 'Nội dung trang (khối)', en: 'Layout' },
    },
    seoGroup,
  ],
};
