import type { Field, GlobalConfig } from 'payload';
import { isAdmin, isAdminUser } from '../access';
import { auditGlobalAfterChange } from '../hooks/auditLog';
import { EMAIL_EVENTS } from '../email/events';
import { isMockEmail } from '../email/env';
import { queueEmail } from '../email/queue';
import { getBrand } from '../email/build';

const ORDER_STATUS_OPTIONS = [
  { label: { vi: 'Đang xử lý', en: 'Processing' }, value: 'processing' },
  { label: { vi: 'Đang giao', en: 'Delivering' }, value: 'delivering' },
  { label: { vi: 'Hoàn thành', en: 'Completed' }, value: 'completed' },
  { label: { vi: 'Đã huỷ', en: 'Cancelled' }, value: 'cancelled' },
];
const APPOINTMENT_STATUS_OPTIONS = [
  { label: { vi: 'Đã xác nhận', en: 'Confirmed' }, value: 'confirmed' },
  { label: { vi: 'Đã huỷ', en: 'Cancelled' }, value: 'cancelled' },
];

// Mỗi sự kiện = 1 nhóm: bật/tắt, tiêu đề, lời mở đầu (song ngữ VI/EN theo locale của admin).
const eventGroups: Field[] = EMAIL_EVENTS.map((ev) => {
  const extra: Field[] = [];
  if (ev.key === 'orderStatusCustomer') {
    extra.push({
      name: 'statuses',
      type: 'select',
      hasMany: true,
      defaultValue: ['delivering', 'completed', 'cancelled'],
      options: ORDER_STATUS_OPTIONS,
      label: { vi: 'Gửi khi đơn chuyển sang', en: 'Send when status becomes' },
    });
  }
  if (ev.key === 'appointmentStatusCustomer') {
    extra.push({
      name: 'statuses',
      type: 'select',
      hasMany: true,
      defaultValue: ['confirmed', 'cancelled'],
      options: APPOINTMENT_STATUS_OPTIONS,
      label: { vi: 'Gửi khi lịch hẹn chuyển sang', en: 'Send when status becomes' },
    });
  }
  return {
    name: ev.key,
    type: 'group',
    label: ev.label,
    admin: {
      description: {
        vi: `${ev.audience === 'staff' ? 'Gửi nội bộ.' : 'Gửi cho khách (chỉ khi có email khách).'} Biến dùng được: ${ev.placeholders}. Để trống = dùng nội dung mặc định.`,
        en: `${ev.audience === 'staff' ? 'Internal.' : 'To the customer (if an email is present).'} Placeholders: ${ev.placeholders}. Empty = default text.`,
      },
    },
    fields: [
      { name: 'enabled', type: 'checkbox', defaultValue: true, label: { vi: 'Bật', en: 'Enabled' } },
      ...extra,
      {
        name: 'subject',
        type: 'text',
        localized: true,
        label: { vi: 'Tiêu đề', en: 'Subject' },
        admin: { placeholder: ev.subject.vi },
      },
      {
        name: 'intro',
        type: 'textarea',
        localized: true,
        label: { vi: 'Lời mở đầu', en: 'Intro' },
        admin: { placeholder: ev.intro.vi, rows: 3 },
      },
    ],
  } satisfies Field;
});

// Cấu hình gửi email (Resend + React Email). Chỉ admin xem/sửa.
export const EmailSettings: GlobalConfig = {
  slug: 'email-settings',
  label: { vi: 'Cấu hình email', en: 'Email settings' },
  admin: { group: { vi: 'Email', en: 'Email' } },
  access: { read: isAdmin, update: isAdmin },
  hooks: { afterChange: [auditGlobalAfterChange] },
  endpoints: [
    {
      // POST /api/globals/email-settings/test  { to }  → gửi email thử (dùng cấu hình đã lưu)
      path: '/test',
      method: 'post',
      handler: async (req) => {
        if (!isAdminUser(req)) return Response.json({ message: 'Không có quyền.' }, { status: 403 });
        const body = (await req.json?.().catch(() => null)) as { to?: string; mock?: boolean } | null;
        const to = String(body?.to || req.user?.email || '').trim();
        if (!/^\S+@\S+\.\S+$/.test(to)) return Response.json({ message: 'Email không hợp lệ.' }, { status: 400 });
        const mock = isMockEmail();
        if (body?.mock === true && !mock) {
          return Response.json({ message: 'Chế độ giả lập đã tắt. Hãy tải lại trang để kiểm tra cấu hình.' }, { status: 409 });
        }
        const brand = await getBrand(req, 'vi');
        const ids = await queueEmail({
          req,
          event: 'test',
          to: [to],
          locale: 'vi',
          subject: `Email thử từ ${brand.name}`,
          template: 'CustomerNotification',
          props: {
            locale: 'vi',
            brand,
            preview: mock ? 'Email thử – giả lập, chưa gửi' : 'Email thử từ ' + brand.name,
            heading: 'Email thử',
            intro: mock
              ? 'Đây là bản giả lập chỉ lưu trong Lịch sử email. Người nhận sẽ không nhận được thư.'
              : `Đây là email thử từ ${brand.name}.\n\nGửi bởi: ${req.user?.email ?? 'admin'}`,
            rows: [{ label: 'Chế độ', value: mock ? 'Mock (không gửi thật)' : 'Resend' }],
          },
          force: true,
        });
        return Response.json({ ok: true, logIds: ids, mock });
      },
    },
  ],
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { vi: 'Người gửi & người nhận', en: 'Sender & recipients' },
          fields: [
            {
              name: 'status',
              type: 'ui',
              admin: { components: { Field: '/payload/components/EmailSettingsStatus#EmailSettingsStatus' } },
            },
            {
              name: 'enabled',
              type: 'checkbox',
              defaultValue: true,
              label: { vi: 'Bật gửi email tự động', en: 'Enable automatic emails' },
              admin: { description: { vi: 'Tắt = không gửi email nào (trừ email thử).', en: 'Off = no emails are sent (except test).' } },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'fromName',
                  type: 'text',
                  label: { vi: 'Tên người gửi', en: 'From name' },
                  admin: { width: '40%', placeholder: "Linh's Furniture" },
                },
                {
                  name: 'fromEmail',
                  type: 'email',
                  label: { vi: 'Email người gửi', en: 'From email' },
                  admin: {
                    width: '60%',
                    placeholder: 'no-reply@linhfurniture.vn',
                    description: {
                      vi: 'Phải thuộc domain đã xác minh trên Resend. Để trống = dùng EMAIL_FROM trong .env.',
                      en: 'Must be on a domain verified in Resend. Empty = EMAIL_FROM env.',
                    },
                  },
                },
              ],
            },
            {
              name: 'replyTo',
              type: 'email',
              label: { vi: 'Email nhận phản hồi (Reply-To)', en: 'Reply-To' },
              admin: { description: { vi: 'Khách bấm "Trả lời" sẽ gửi về địa chỉ này.', en: 'Replies from customers go here.' } },
            },
            {
              name: 'staffRecipients',
              type: 'array',
              label: { vi: 'Email nội bộ nhận thông báo (đơn hàng, lead, lịch hẹn)', en: 'Staff notification recipients' },
              labels: { singular: { vi: 'Email', en: 'Email' }, plural: { vi: 'Email', en: 'Emails' } },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'email', type: 'email', required: true, label: { vi: 'Email', en: 'Email' }, admin: { width: '50%' } },
                    {
                      name: 'events',
                      type: 'select',
                      hasMany: true,
                      label: { vi: 'Chỉ nhận các loại (trống = tất cả)', en: 'Only these (empty = all)' },
                      options: [
                        { value: 'order', label: { vi: 'Đơn hàng', en: 'Orders' } },
                        { value: 'lead', label: { vi: 'Lead', en: 'Leads' } },
                        { value: 'appointment', label: { vi: 'Lịch hẹn', en: 'Appointments' } },
                      ],
                      admin: { width: '50%' },
                    },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'notifyAdmins',
                  type: 'checkbox',
                  defaultValue: false,
                  label: { vi: 'Gửi thêm cho mọi tài khoản Admin', en: 'Also notify every admin user' },
                  admin: { width: '50%' },
                },
                {
                  name: 'notifyAssignee',
                  type: 'checkbox',
                  defaultValue: true,
                  label: { vi: 'Gửi thêm cho Sale phụ trách (nếu đã giao)', en: 'Also notify the assigned sale' },
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
        {
          label: { vi: 'Sự kiện & nội dung', en: 'Events & content' },
          description: {
            vi: 'Bật/tắt từng loại email và sửa tiêu đề / lời mở đầu. Đổi ngôn ngữ (VI/EN) ở góc trên để sửa bản tiếng Anh cho khách nước ngoài.',
            en: 'Toggle each email and edit subject / intro. Switch locale (VI/EN) at the top to edit the English version.',
          },
          fields: eventGroups,
        },
      ],
    },
  ],
};
