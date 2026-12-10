import type { GlobalConfig } from 'payload';
import { anyone, isAdmin } from '../access';
import { auditGlobalAfterChange } from '../hooks/auditLog';

// Chân trang: cột liên kết, giới thiệu ngắn, bản quyền, mạng xã hội.
export const Footer: GlobalConfig = {
  slug: 'footer',
  label: { vi: 'Chân trang', en: 'Footer' },
  admin: { group: { vi: 'Cấu hình web', en: 'Site config' } },
  access: { read: anyone, update: isAdmin },
  hooks: { afterChange: [auditGlobalAfterChange] },
  fields: [
    {
      name: 'about',
      type: 'textarea',
      localized: true,
      label: { vi: 'Giới thiệu ngắn', en: 'About text' },
    },
    {
      name: 'columns',
      type: 'array',
      maxRows: 4,
      label: { vi: 'Cột liên kết', en: 'Link columns' },
      // Không dùng nữa: cột liên kết footer dựng từ cấu hình menu (src/data/menu.ts) để luôn khớp menu header (bug sheet STT 34).
      admin: { hidden: true },
      labels: { singular: { vi: 'Cột', en: 'Column' }, plural: { vi: 'Cột', en: 'Columns' } },
      fields: [
        { name: 'title', type: 'text', localized: true, required: true, label: { vi: 'Tiêu đề cột', en: 'Title' } },
        {
          name: 'links',
          type: 'array',
          label: { vi: 'Liên kết', en: 'Links' },
          labels: { singular: { vi: 'Liên kết', en: 'Link' }, plural: { vi: 'Liên kết', en: 'Links' } },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'label', type: 'text', localized: true, required: true, label: { vi: 'Nhãn', en: 'Label' }, admin: { width: '50%' } },
                { name: 'href', type: 'text', required: true, label: { vi: 'Đường dẫn', en: 'URL' }, admin: { width: '50%' } },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'copyright',
      type: 'text',
      localized: true,
      label: { vi: 'Dòng bản quyền', en: 'Copyright' },
      admin: { description: 'Có thể dùng {year} để chèn năm hiện tại.' },
    },
    {
      name: 'socialLinks',
      type: 'array',
      label: { vi: 'Mạng xã hội', en: 'Social links' },
      labels: { singular: { vi: 'Liên kết', en: 'Link' }, plural: { vi: 'Liên kết', en: 'Links' } },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'platform',
              type: 'select',
              required: true,
              label: { vi: 'Nền tảng', en: 'Platform' },
              admin: { width: '33%' },
              options: [
                { label: 'Facebook', value: 'facebook' },
                { label: 'Instagram', value: 'instagram' },
                { label: 'Zalo', value: 'zalo' },
                { label: 'TikTok', value: 'tiktok' },
                { label: 'YouTube', value: 'youtube' },
                { label: 'Pinterest', value: 'pinterest' },
              ],
            },
            { name: 'url', type: 'text', required: true, label: { vi: 'URL', en: 'URL' }, admin: { width: '33%' } },
            { name: 'label', type: 'text', localized: true, label: { vi: 'Nhãn (aria)', en: 'Label (aria)' }, admin: { width: '33%' } },
          ],
        },
      ],
    },
  ],
};
