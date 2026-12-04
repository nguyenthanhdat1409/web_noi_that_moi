import type { Block } from 'payload';
import { linkGroup } from './shared';

// "Về Linh's Furniture" – câu chuyện thương hiệu + số liệu nổi bật.
export const BrandStoryBlock: Block = {
  slug: 'brandStory',
  interfaceName: 'BrandStoryBlock',
  labels: { singular: { vi: 'Câu chuyện thương hiệu', en: 'Brand story' }, plural: { vi: 'Câu chuyện thương hiệu', en: 'Brand stories' } },
  fields: [
    { name: 'kicker', type: 'text', localized: true, label: { vi: 'Dòng nhỏ phía trên', en: 'Kicker' } },
    {
      name: 'heading',
      type: 'text',
      localized: true,
      required: true,
      label: { vi: 'Tiêu đề', en: 'Heading' },
      admin: { description: 'Bọc chữ nghiêng bằng *...*' },
    },
    { name: 'text', type: 'textarea', localized: true, label: { vi: 'Nội dung', en: 'Text' } },
    { name: 'image', type: 'upload', relationTo: 'media', label: { vi: 'Ảnh', en: 'Image' } },
    { name: 'alt', type: 'text', localized: true, label: { vi: 'Mô tả ảnh (alt)', en: 'Alt text' } },
    {
      name: 'facts',
      type: 'array',
      maxRows: 4,
      label: { vi: 'Điểm nổi bật', en: 'Facts' },
      labels: { singular: { vi: 'Điểm', en: 'Fact' }, plural: { vi: 'Điểm', en: 'Facts' } },
      fields: [
        {
          name: 'value',
          type: 'text',
          localized: true,
          required: true,
          label: { vi: 'Giá trị', en: 'Value' },
          admin: { description: 'VD: 2016 (số sẽ có hiệu ứng đếm), Gỗ tự nhiên' },
        },
        { name: 'label', type: 'text', localized: true, label: { vi: 'Diễn giải', en: 'Label' } },
      ],
    },
    linkGroup('link', { vi: 'Nút liên kết', en: 'Button link' }),
  ],
};
