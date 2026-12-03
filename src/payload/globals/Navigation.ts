import type { GlobalConfig } from 'payload';
import { anyone, isAdmin } from '../access';
import { auditGlobalAfterChange } from '../hooks/auditLog';

// Menu chính + mega menu sản phẩm.
export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: { vi: 'Menu điều hướng', en: 'Navigation' },
  admin: { group: { vi: 'Cấu hình web', en: 'Site config' } },
  access: { read: anyone, update: isAdmin },
  hooks: { afterChange: [auditGlobalAfterChange] },
  fields: [
    {
      name: 'mainNav',
      type: 'array',
      label: { vi: 'Menu chính', en: 'Main menu' },
      labels: { singular: { vi: 'Mục', en: 'Item' }, plural: { vi: 'Mục', en: 'Items' } },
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
    {
      name: 'megaMenu',
      type: 'array',
      label: { vi: 'Mega menu sản phẩm', en: 'Products mega menu' },
      labels: { singular: { vi: 'Nhóm', en: 'Group' }, plural: { vi: 'Nhóm', en: 'Groups' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'title', type: 'text', localized: true, required: true, label: { vi: 'Tiêu đề nhóm', en: 'Title' }, admin: { width: '50%' } },
            { name: 'href', type: 'text', required: true, label: { vi: 'Đường dẫn', en: 'URL' }, admin: { width: '50%' } },
          ],
        },
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          label: { vi: 'Ảnh nhóm', en: 'Group image' },
          admin: {
            description: {
              vi: 'Chọn ảnh có sẵn trong Thư viện media hoặc tải ảnh mới. Nên dùng ảnh vuông 1:1 (khung trên menu là hình vuông). Để trống = menu hiện khung trống.',
              en: 'Pick an image from the Media library or upload a new one. Square 1:1 images work best (the menu frame is square). Empty = empty frame on the menu.',
            },
          },
        },
        {
          name: 'items',
          type: 'array',
          label: { vi: 'Mục con', en: 'Items' },
          labels: { singular: { vi: 'Mục', en: 'Item' }, plural: { vi: 'Mục', en: 'Items' } },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'label', type: 'text', localized: true, required: true, label: { vi: 'Nhãn', en: 'Label' }, admin: { width: '50%' } },
                { name: 'href', type: 'text', label: { vi: 'Đường dẫn', en: 'URL' }, admin: { width: '50%' } },
              ],
            },
          ],
        },
      ],
    },
  ],
};
