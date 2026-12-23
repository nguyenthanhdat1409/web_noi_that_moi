import type { GlobalConfig } from 'payload';
import { warrantyMonths } from '../../lib/warranty';
import { approvedBank } from '../../lib/checkout/bankTransfer';
import { anyone, isAdmin } from '../access';
import { auditGlobalAfterChange } from '../hooks/auditLog';

const DAYS = [
  { vi: 'Chủ nhật', en: 'Sunday' },
  { vi: 'Thứ 2', en: 'Monday' },
  { vi: 'Thứ 3', en: 'Tuesday' },
  { vi: 'Thứ 4', en: 'Wednesday' },
  { vi: 'Thứ 5', en: 'Thursday' },
  { vi: 'Thứ 6', en: 'Friday' },
  { vi: 'Thứ 7', en: 'Saturday' },
];

// Thông tin showroom / doanh nghiệp dùng chung toàn web. Chỉ admin được sửa.
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: { vi: 'Thông tin showroom', en: 'Site settings' },
  admin: { group: { vi: 'Cấu hình web', en: 'Site config' } },
  access: { read: anyone, update: isAdmin },
  hooks: { afterChange: [auditGlobalAfterChange] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { vi: 'Doanh nghiệp', en: 'Business' },
          fields: [
            { name: 'name', type: 'text', required: true, label: { vi: 'Tên thương hiệu', en: 'Brand name' } },
            {
              name: 'warrantyMonths', type: 'number', min: 1,
              label: { vi: 'Thời hạn bảo hành (tháng)', en: 'Warranty period (months)' },
              validate: (value: unknown) => value == null || value === '' || warrantyMonths(value) !== null || 'Nhập số tháng nguyên dương hoặc để trống.',
              admin: {
                step: 1,
                description: {
                  vi: 'Để trống dùng thời hạn mặc định 12 tháng. Dùng {{warrantyMonths}} tháng trên trang chính sách bảo hành.',
                  en: 'Leave blank for the default 12 months. Use {{warrantyMonths}} months on the warranty policy page.',
                },
              },
            },
            { name: 'foundingYear', type: 'number', min: 1800, max: new Date().getFullYear(), admin: { step: 1 }, label: { vi: 'Năm thành lập', en: 'Year founded' } },
            {
              name: 'aboutHighlights', type: 'array', maxRows: 3,
              validate: value => !value?.length || value.length === 3 || 'Nhập đủ 3 mục hoặc để trống để dùng nội dung mặc định.',
              label: { vi: 'Ba điểm nổi bật ở Về chúng tôi', en: 'Three About page highlights' },
              fields: [
                { name: 'heading', type: 'text', required: true, localized: true, maxLength: 42, label: { vi: 'Tiêu đề', en: 'Heading' } },
                { name: 'caption', type: 'text', required: true, localized: true, maxLength: 90, label: { vi: 'Chú thích', en: 'Caption' } },
              ],
            },
            { name: 'company', type: 'text', localized: true, label: { vi: 'Tên công ty', en: 'Company name' } },
            { name: 'taxId', type: 'text', label: { vi: 'Mã số thuế', en: 'Tax ID' } },
            {
              name: 'promo',
              type: 'text',
              localized: true,
              label: { vi: 'Thông báo thanh trên cùng', en: 'Top bar promo' },
            },
          ],
        },
        {
          label: { vi: 'Liên hệ', en: 'Contact' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'phone', type: 'text', required: true, label: { vi: 'Số điện thoại (liền)', en: 'Phone (raw)' }, admin: { width: '50%', placeholder: '0902317767' } },
                { name: 'phoneDisplay', type: 'text', label: { vi: 'Số điện thoại hiển thị', en: 'Phone (display)' }, admin: { width: '50%', placeholder: '0902 317 767' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'email', type: 'email', label: { vi: 'Email', en: 'Email' }, admin: { width: '50%' } },
                {
                  name: 'emailAlt',
                  type: 'email',
                  label: { vi: 'Email phụ', en: 'Secondary email' },
                  admin: { width: '50%', description: { vi: 'Hiện thêm ở trang Liên hệ. Để trống = ẩn.', en: 'Also shown on the Contact page. Empty = hidden.' } },
                },
              ],
            },
            { name: 'zalo', type: 'text', label: { vi: 'Link Zalo', en: 'Zalo URL' } },
            { name: 'facebook', type: 'text', label: { vi: 'Facebook', en: 'Facebook' } },
            { name: 'instagram', type: 'text', label: { vi: 'Instagram', en: 'Instagram' } },
          ],
        },
        {
          label: { vi: 'Bộ Công Thương', en: 'Ministry registration' },
          description: {
            vi: 'Logo "Đã thông báo Bộ Công Thương" ở chân trang. Tải ảnh logo được cấp khi hồ sơ trên online.gov.vn được duyệt, và dán link hồ sơ của website. Chưa có ảnh = ẩn.',
            en: 'The "Registered with the Ministry of Industry and Trade" badge in the footer. Upload the badge issued on online.gov.vn and paste the record link. No image = hidden.',
          },
          fields: [
            { name: 'moitLogo', type: 'upload', relationTo: 'media', label: { vi: 'Ảnh logo "Đã thông báo"', en: 'Badge image' } },
            {
              name: 'moitUrl',
              type: 'text',
              label: { vi: 'Link hồ sơ trên online.gov.vn', en: 'Record URL on online.gov.vn' },
              admin: { placeholder: 'http://online.gov.vn/Home/WebDetails/…' },
              validate: (v: unknown) => !v || (typeof v === 'string' && /^https?:\/\/\S+$/.test(v.trim())) || 'Link phải bắt đầu bằng http:// hoặc https://',
            },
          ],
        },
        {
          label: { vi: 'Địa chỉ', en: 'Address' },
          fields: [
            { name: 'address', type: 'text', localized: true, label: { vi: 'Địa chỉ đầy đủ', en: 'Full address' } },
            { name: 'addressShort', type: 'text', localized: true, label: { vi: 'Địa chỉ ngắn', en: 'Short address' } },
            {
              name: 'maps',
              type: 'text',
              label: { vi: 'Link Google Maps (tuỳ chọn)', en: 'Google Maps URL (optional)' },
              admin: {
                description: {
                  vi: 'Để trống = tự tạo từ Tên doanh nghiệp + Địa chỉ đầy đủ (khuyến nghị). Bản đồ nhúng và nút "Chỉ đường" luôn dùng Tên + Địa chỉ.',
                  en: 'Empty = generated from business name + full address (recommended). The embedded map and "Directions" always use name + address.',
                },
              },
            },
            {
              name: 'geo',
              type: 'group',
              label: { vi: 'Toạ độ', en: 'Coordinates' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'lat', type: 'number', label: { vi: 'Vĩ độ', en: 'Latitude' }, admin: { width: '50%', step: 0.0000001 } },
                    { name: 'lng', type: 'number', label: { vi: 'Kinh độ', en: 'Longitude' }, admin: { width: '50%', step: 0.0000001 } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: { vi: 'Giờ mở cửa', en: 'Opening hours' },
          fields: [
            {
              name: 'bookingCapacity', type: 'number', min: 1, max: 100, defaultValue: 1,
              label: { vi: 'Số khách tối đa mỗi khung giờ', en: 'Maximum guests per time slot' },
              admin: { step: 1 },
              validate: (v: unknown) => v == null || (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 100)
                || 'Nhập số nguyên từ 1 đến 100 / Enter an integer from 1 to 100',
            },
            {
              name: 'bookingClosures', type: 'array',
              label: { vi: 'Ngày nghỉ bổ sung', en: 'Additional closed dates' },
              fields: [{
                name: 'date', type: 'text', required: true,
                label: { vi: 'Ngày nghỉ (YYYY-MM-DD)', en: 'Closed date (YYYY-MM-DD)' },
                validate: (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
                  && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v)
                  || 'Ngày không hợp lệ / Invalid date (YYYY-MM-DD)',
              }],
            },
            {
              name: 'openingHours',
              type: 'array',
              maxRows: 7,
              label: { vi: 'Giờ mở cửa theo thứ', en: 'Opening hours by day' },
              labels: { singular: { vi: 'Ngày', en: 'Day' }, plural: { vi: 'Ngày', en: 'Days' } },
              fields: [
                {
                  name: 'dayOfWeek',
                  type: 'select',
                  required: true,
                  label: { vi: 'Thứ', en: 'Day' },
                  options: DAYS.map((label, i) => ({ label, value: String(i) })),
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'open', type: 'number', min: 0, max: 24, label: { vi: 'Mở (giờ)', en: 'Opens (hour)' }, admin: { width: '33%', step: 0.5 } },
                    { name: 'close', type: 'number', min: 0, max: 24, label: { vi: 'Đóng (giờ)', en: 'Closes (hour)' }, admin: { width: '33%', step: 0.5 } },
                    { name: 'closed', type: 'checkbox', defaultValue: false, label: { vi: 'Nghỉ', en: 'Closed' }, admin: { width: '33%' } },
                  ],
                },
              ],
            },
            {
              name: 'hoursText',
              type: 'text',
              localized: true,
              label: { vi: 'Giờ mở cửa (dòng hiển thị)', en: 'Hours text' },
              admin: { placeholder: 'Thứ 2 – Thứ 7: 9:00 – 19:00 · Chủ nhật: 9:00 – 18:00' },
            },
          ],
        },
        {
          label: { vi: 'Thanh toán', en: 'Payment' },
          description: { vi: 'Email nhận thông báo đã chuyển sang menu Email › Cấu hình email.', en: 'Notification emails moved to Email › Email settings.' },
          fields: [
            {
              name: 'bankTransfer',
              type: 'group',
              label: { vi: 'Chuyển khoản ngân hàng', en: 'Bank transfer' },
              admin: { description: '⚠ Chuyển khoản và VietQR bị tắt nếu tài khoản chưa duyệt, thiếu thông tin hoặc có dữ liệu demo. Kiểm tra đúng ngân hàng, số tài khoản và người nhận trước khi duyệt.' },
              fields: [
                { name: 'bankName', type: 'text', label: { vi: 'Ngân hàng', en: 'Bank' }, admin: { description: 'Nhập tên ngắn VietQR, ví dụ Vietcombank, ACB, BIDV, Techcombank hoặc MBBank.' } },
                { name: 'accountNumber', type: 'text', label: { vi: 'Số tài khoản', en: 'Account number' } },
                { name: 'accountName', type: 'text', label: { vi: 'Chủ tài khoản', en: 'Account name' } },
                {
                  name: 'transferNote',
                  type: 'textarea',
                  localized: true,
                  label: { vi: 'Hướng dẫn / nội dung chuyển khoản', en: 'Transfer note' },
                  admin: { description: 'Có thể dùng {orderNumber} để chèn mã đơn.' },
                },
                {
                  name: 'approved',
                  type: 'checkbox',
                  defaultValue: false,
                  label: { vi: 'Đã xác minh tài khoản và cho phép chuyển khoản', en: 'Account verified and bank transfer enabled' },
                  validate: (value, { siblingData }) => !value || !!approvedBank({ ...siblingData, approved: true })
                    || 'Không thể duyệt. Kiểm tra tên ngắn VietQR, số tài khoản (6–19 chữ số), chủ tài khoản và xoá thông tin demo.',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
