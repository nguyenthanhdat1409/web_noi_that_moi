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
        { name: 'image', type: 'upload', relationTo: 'media', label: { vi: 'Ảnh', en: 'Image' } },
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
    {
      name: 'brandLinks',
      type: 'array',
      label: { vi: 'Thương hiệu khác (link ngoài)', en: 'Other brands (external links)' },
      labels: { singular: { vi: 'Thương hiệu', en: 'Brand' }, plural: { vi: 'Thương hiệu', en: 'Brands' } },
      admin: {
        description: {
          vi: 'Hiện ở cuối menu Sản phẩm (máy tính) và trong menu điện thoại. Để trống danh sách = ẩn mục này.',
          en: 'Shown at the bottom of the Products menu (desktop) and in the mobile menu. Empty list = hidden.',
        },
      },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', localized: true, required: true, label: { vi: 'Tên hiển thị', en: 'Label' }, admin: { width: '40%' } },
            {
              name: 'url',
              type: 'text',
              required: true,
              label: { vi: 'Đường dẫn (URL)', en: 'URL' },
              admin: { width: '60%', placeholder: 'https://…' },
              validate: (v: unknown) => (typeof v === 'string' && /^https?:\/\/[^\s]+\.[^\s]+$/.test(v.trim())) || 'URL phải bắt đầu bằng http:// hoặc https://',
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'note', type: 'text', localized: true, label: { vi: 'Mô tả ngắn (tuỳ chọn)', en: 'Short note (optional)' }, admin: { width: '70%' } },
            { name: 'newTab', type: 'checkbox', defaultValue: true, label: { vi: 'Mở tab mới', en: 'Open in new tab' }, admin: { width: '30%', style: { alignSelf: 'center' } } },
          ],
        },
      ],
    },
  ],
};
