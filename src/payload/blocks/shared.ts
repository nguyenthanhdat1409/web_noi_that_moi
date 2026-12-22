import type { Field } from 'payload';

// Tạo URL xem trước (route /api/preview do frontend xử lý).
export const previewUrl = (path: string, locale?: string): string => {
  const base = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';
  const loc = locale && locale !== 'vi' ? `&locale=${encodeURIComponent(locale)}` : '';
  return `${base}/api/preview?path=${encodeURIComponent(path)}${loc}`;
};

// Liên kết: nhãn (đa ngôn ngữ) + đường dẫn + mở tab mới.
export const linkFields = (opts: { labelRequired?: boolean; hrefRequired?: boolean } = {}): Field[] => [
  {
    type: 'row',
    fields: [
      {
        name: 'label',
        type: 'text',
        localized: true,
        required: opts.labelRequired,
        label: { vi: 'Nhãn', en: 'Label' },
        admin: { width: '50%' },
      },
      {
        name: 'href',
        type: 'text',
        required: opts.hrefRequired,
        label: { vi: 'Đường dẫn', en: 'URL' },
        admin: { width: '50%', description: 'VD: /phong-khach, #bo-suu-tap, https://...' },
      },
    ],
  },
  {
    name: 'newTab',
    type: 'checkbox',
    defaultValue: false,
    label: { vi: 'Mở tab mới', en: 'Open in new tab' },
  },
];

export const linkGroup = (name = 'link', label = { vi: 'Liên kết', en: 'Link' }): Field => ({
  name,
  type: 'group',
  label,
  fields: linkFields(),
});

// Nút kêu gọi hành động. action = 'booking' mở form đặt lịch xem showroom thay vì điều hướng.
export const ctaButtons = (name = 'buttons', maxRows = 3): Field => ({
  name,
  type: 'array',
  maxRows,
  label: { vi: 'Nút bấm', en: 'Buttons' },
  labels: { singular: { vi: 'Nút', en: 'Button' }, plural: { vi: 'Nút', en: 'Buttons' } },
  fields: [
    {
      name: 'action',
      type: 'select',
      defaultValue: 'link',
      label: { vi: 'Hành động', en: 'Action' },
      options: [
        { label: { vi: 'Liên kết', en: 'Link' }, value: 'link' },
        { label: { vi: 'Mở form đặt lịch showroom', en: 'Open showroom booking' }, value: 'booking' },
        { label: { vi: 'Gọi điện', en: 'Phone call' }, value: 'phone' },
        { label: { vi: 'Zalo', en: 'Zalo' }, value: 'zalo' },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'label',
          type: 'text',
          localized: true,
          required: true,
          label: { vi: 'Nhãn', en: 'Label' },
          admin: { width: '50%' },
        },
        {
          name: 'href',
          type: 'text',
          label: { vi: 'Đường dẫn', en: 'URL' },
          admin: {
            width: '50%',
            condition: (_, sibling) => !sibling?.action || sibling.action === 'link',
          },
        },
      ],
    },
    {
      name: 'style',
      type: 'select',
      defaultValue: 'primary',
      label: { vi: 'Kiểu nút', en: 'Style' },
      options: [
        { label: { vi: 'Chính', en: 'Primary' }, value: 'primary' },
        { label: { vi: 'Viền', en: 'Outline' }, value: 'outline' },
        { label: { vi: 'Chữ', en: 'Text' }, value: 'text' },
      ],
    },
  ],
});

// Tiêu đề khu vực: kicker + heading + intro (dùng chung cho các khối).
export const sectionHeadFields: Field[] = [
  { name: 'kicker', type: 'text', localized: true, label: { vi: 'Dòng nhỏ phía trên', en: 'Kicker' } },
  { name: 'heading', type: 'text', localized: true, label: { vi: 'Tiêu đề', en: 'Heading' } },
  { name: 'intro', type: 'textarea', localized: true, label: { vi: 'Mô tả ngắn', en: 'Intro' } },
];

// Alt text cho ảnh (ghi đè alt của media nếu cần).
export const altField: Field = {
  name: 'alt',
  type: 'text',
  localized: true,
  label: { vi: 'Mô tả ảnh (alt)', en: 'Image alt text' },
  admin: { description: 'Để trống sẽ dùng alt của ảnh trong thư viện.' },
};

export const anchorField: Field = {
  name: 'anchor',
  type: 'text',
  label: { vi: 'ID neo (anchor)', en: 'Anchor ID' },
  admin: { description: 'VD: bo-suu-tap → liên kết #bo-suu-tap' },
};
