import type { GlobalConfig } from 'payload';
import { anyone, isAdmin } from '../access';
import { auditGlobalAfterChange } from '../hooks/auditLog';

// Chữ / thứ tự menu header nằm trong src/data/menu.ts. Global này giữ phần admin tự sửa được:
//   - Ảnh từng phòng + danh mục thuộc phòng (menu "Theo phòng", trang chủ, trang phòng),
//   - Thương hiệu khác.
// "Menu chính" (mainNav) không còn dùng (menu lấy từ src/data/menu.ts) → ẩn khỏi admin.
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
      admin: {
        hidden: true,
        description: {
          vi: 'Hiện sau 3 menu xổ xuống cố định: Sản phẩm · Theo phòng · Bộ sưu tập. Mục "/ve-chung-toi" tự xổ xuống kèm Thương hiệu khác.',
          en: 'Shown after the 3 fixed dropdowns: Products · Rooms · Collections. The "/ve-chung-toi" item gets a dropdown with Other brands.',
        },
      },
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
      label: { vi: 'Phòng: ảnh & danh mục ("Theo phòng")', en: 'Rooms: images & categories' },
      labels: { singular: { vi: 'Phòng', en: 'Room' }, plural: { vi: 'Phòng', en: 'Rooms' } },
      admin: {
        description: {
          vi: 'THAY ẢNH PHÒNG Ở ĐÂY: "Ảnh phòng" dùng cho menu "Theo phòng", ô "Chọn theo phòng" ở trang chủ và ảnh đầu trang phòng. Để trống = ô trống (không tự lấy ảnh khác). Phòng nhận ra theo "Đường dẫn" (/phong-khach, /phong-an, /phong-ngu, /phong-lam-viec, /phong-tho). "Danh mục thuộc phòng" = danh mục loại, đường dẫn /danh-muc/<slug> – trang phòng hiện sản phẩm của đúng các danh mục này.',
          en: 'CHANGE ROOM IMAGES HERE: "Room image" is used in the "Rooms" menu, the homepage "Shop by room" tiles and the room page header. Empty = empty frame. Rooms are matched by URL (/phong-khach, /phong-an, /phong-ngu, /phong-lam-viec, /phong-tho). "Categories in this room" = type categories (/danh-muc/<slug>); the room page lists their products.',
        },
      },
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
          label: { vi: 'Ảnh phòng', en: 'Room image' },
          admin: { description: { vi: 'Ảnh chụp trong không gian thật của phòng, ngang (tỉ lệ ~4:3). Để trống = ô trống.', en: 'A real room photo, landscape (~4:3). Empty = empty frame.' } },
        },
        {
          name: 'items',
          type: 'array',
          label: { vi: 'Danh mục thuộc phòng', en: 'Categories in this room' },
          labels: { singular: { vi: 'Danh mục', en: 'Category' }, plural: { vi: 'Danh mục', en: 'Categories' } },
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
          vi: 'Hiện trong menu xổ xuống "Về chúng tôi" (máy tính và điện thoại). Để trống danh sách = ẩn mục này.',
          en: 'Shown in the "About us" dropdown (desktop and mobile). Empty list = hidden.',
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
