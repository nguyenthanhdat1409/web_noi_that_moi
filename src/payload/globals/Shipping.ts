import type { GlobalConfig } from 'payload';
import { isAdmin } from '../access';
import { auditGlobalAfterChange } from '../hooks/auditLog';

const validateVnd = (value?: number | null) =>
  value == null || (Number.isSafeInteger(value) && value >= 0) || 'Nhập số tiền nguyên không âm (VND).';

const Shipping: GlobalConfig = {
  slug: 'shipping',
  admin: { group: { vi: 'Cấu hình web', en: 'Site config' } },
  label: { vi: 'Giao hàng & lắp đặt', en: 'Delivery & installation' },
  access: { read: isAdmin, update: isAdmin },
  hooks: { afterChange: [auditGlobalAfterChange] },
  fields: [
    {
      name: 'useDefaultPolicy', type: 'checkbox', defaultValue: true,
      label: { vi: 'Miễn phí từ 1.000.000đ tại Quận 1–12 và Bình Thạnh, TP.HCM', en: 'Free from VND 1,000,000 in HCMC Districts 1–12 and Bình Thạnh' },
    },
    {
      name: 'zones', type: 'array', label: { vi: 'Khu vực', en: 'Delivery zones' },
      admin: { description: {
        vi: 'Dòng khớp đầu tiên thay thế chính sách mặc định của khu vực. Để trống phí để gọi báo giá, nhập 0 để miễn phí.',
        en: 'The first matching row replaces the default policy for that district. Leave fee blank for a call or enter 0 for free delivery.',
      } },
      fields: [
        { name: 'province', type: 'text', required: true, maxLength: 80, label: { vi: 'Tỉnh/thành', en: 'Province/city' } },
        { name: 'district', type: 'text', required: true, maxLength: 80, label: { vi: 'Quận/huyện', en: 'District' } },
        { name: 'fee', type: 'number', min: 0, validate: validateVnd, admin: { step: 1 }, label: { vi: 'Phí giao và lắp đặt (đ)', en: 'Delivery and installation fee (VND)' } },
        { name: 'freeFrom', type: 'number', min: 0, validate: validateVnd, admin: { step: 1 }, label: { vi: 'Miễn phí từ (đ)', en: 'Free from (VND)' } },
      ],
    },
  ],
};

export default Shipping;
