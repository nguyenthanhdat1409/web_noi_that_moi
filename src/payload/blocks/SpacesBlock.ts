import type { Block } from 'payload';
import { linkGroup, sectionHeadFields } from './shared';

// "Chọn theo phòng" – lưới ảnh các phòng. Danh sách phòng (tên, ảnh, mô tả, đường dẫn) lấy từ
// Menu điều hướng → Menu "Theo phòng" để menu và trang chủ luôn khớp; "items" chỉ còn để tương thích dữ liệu cũ.
export const SpacesBlock: Block = {
  slug: 'spaces',
  interfaceName: 'SpacesBlock',
  labels: {
    singular: { vi: 'Chọn theo phòng (phòng lấy từ Menu "Theo phòng")', en: 'Shop by room (rooms from the "Rooms" menu)' },
    plural: { vi: 'Chọn theo phòng', en: 'Shop by room' },
  },
  fields: [
    ...sectionHeadFields,
    linkGroup('viewAll', { vi: 'Liên kết "Tất cả sản phẩm"', en: '"View all" link' }),
    {
      name: 'items',
      type: 'array',
      admin: { hidden: true },
      label: { vi: 'Không gian', en: 'Spaces' },
      labels: { singular: { vi: 'Không gian', en: 'Space' }, plural: { vi: 'Không gian', en: 'Spaces' } },
      fields: [
        {
          name: 'category',
          type: 'relationship',
          relationTo: 'categories',
          label: { vi: 'Danh mục', en: 'Category' },
          admin: { description: 'Tuỳ chọn. Nếu chọn, tên/đường dẫn/ảnh để trống sẽ lấy từ danh mục.' },
        },
        { name: 'name', type: 'text', localized: true, label: { vi: 'Tên', en: 'Name' } },
        { name: 'href', type: 'text', label: { vi: 'Đường dẫn', en: 'URL' } },
        { name: 'image', type: 'upload', relationTo: 'media', label: { vi: 'Ảnh', en: 'Image' } },
        { name: 'alt', type: 'text', localized: true, label: { vi: 'Mô tả ảnh (alt)', en: 'Alt text' } },
        { name: 'cutout', type: 'checkbox', defaultValue: false, label: { vi: 'Ảnh tách nền', en: 'Cut-out image' } },
      ],
    },
  ],
};
