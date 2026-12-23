import type { GlobalConfig } from 'payload';
import { isAdmin } from '../access';
import { auditGlobalAfterChange } from '../hooks/auditLog';
import { reviewSource } from '../../lib/socialProof';

export const Reviews: GlobalConfig = {
  slug: 'reviews',
  label: { vi: 'Khách hàng nói gì', en: 'Customer reviews' },
  admin: { group: { vi: 'Nội dung', en: 'Content' } },
  access: { read: isAdmin, update: isAdmin },
  hooks: { afterChange: [auditGlobalAfterChange] },
  fields: [{
    name: 'entries', type: 'array', label: { vi: 'Đánh giá từ Google', en: 'Google reviews' },
    fields: [
      { name: 'author', type: 'text', required: true, label: { vi: 'Tên hiển thị', en: 'Display name' } },
      { name: 'quote', type: 'textarea', required: true, localized: true, label: { vi: 'Lời khách hàng', en: 'Customer quote' } },
      { name: 'source', type: 'text', required: true, label: { vi: 'Liên kết đánh giá Google Maps', en: 'Google Maps review link' },
        validate: (value: string | null | undefined) => reviewSource(value) || 'Vui lòng nhập liên kết HTTPS tới đánh giá trên Google Maps.' },
      { name: 'approved', type: 'checkbox', defaultValue: false, label: { vi: 'Đã đối chiếu nguồn và duyệt đăng', en: 'Source verified and approved' } },
      { name: 'photoConsent', type: 'checkbox', defaultValue: false, label: { vi: 'Khách đã đồng ý đăng ảnh', en: 'Customer has consented to photo publication' } },
      { name: 'photo', type: 'upload', relationTo: 'media', label: { vi: 'Ảnh công trình', en: 'Project photo' },
        admin: { condition: (_, sibling) => sibling.photoConsent === true } },
      { name: 'products', type: 'relationship', relationTo: 'products', hasMany: true,
        label: { vi: 'Sản phẩm liên quan', en: 'Related products' }, admin: { description: 'Để trống nếu đánh giá chỉ xuất hiện ở trang chủ.' } },
    ],
  }],
};
