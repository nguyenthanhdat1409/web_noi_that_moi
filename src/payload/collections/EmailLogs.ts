import type { CollectionConfig } from 'payload';
import { isAdmin, isAdminUser } from '../access';
import { renderEmail, TEMPLATES, type TemplateName } from '../email/render';
import { EMAIL_EVENT_OPTIONS, EMAIL_STATUS_OPTIONS } from '../email/events';
import { emailLogWhere } from '../email/logWhere';

const dt = { date: { pickerAppearance: 'dayAndTime' as const, displayFormat: 'dd/MM/yyyy HH:mm' } };

// Lịch sử email: mỗi bản ghi = 1 email gửi cho 1 người. Trạng thái cập nhật qua webhook Resend
// (sent → delivered → opened → clicked, hoặc bounced / complained / failed).
// Chỉ ghi qua Local API (overrideAccess); admin xem và xoá được, không sửa tay.
export const EmailLogs: CollectionConfig = {
  slug: 'email-logs',
  labels: {
    singular: { vi: 'Lịch sử email', en: 'Email log' },
    plural: { vi: 'Lịch sử email', en: 'Email logs' },
  },
  defaultSort: '-createdAt',
  forceSelect: { provider: true },
  hooks: {
    // Log cũ có provider=mock nhưng status=sent. Lọc trước khi phân trang và đếm.
    beforeOperation: [
      ({ operation, args }) => {
        if ((operation === 'read' || operation === 'find' || operation === 'count') && 'where' in args && args.where) {
          args.where = emailLogWhere(args.where);
        }
      },
    ],
    afterRead: [
      ({ doc }) => {
        if (doc.provider !== 'mock') return doc;
        if ('status' in doc) doc.status = 'mock';
        if ('sentAt' in doc) doc.sentAt = null;
        return doc;
      },
    ],
  },
  admin: {
    useAsTitle: 'subject',
    group: { vi: 'Email', en: 'Email' },
    defaultColumns: ['createdAt', 'to', 'event', 'subject', 'status', 'provider', 'openCount', 'related'],
    listSearchableFields: ['to', 'subject', 'messageId'],
    description: {
      vi: 'Email giả lập chỉ lưu tại đây. “Đã gửi” nghĩa là Resend đã nhận yêu cầu. Webhook xác nhận khi thư đến máy chủ người nhận.',
      en: 'Mock emails are only logged. Sent means Resend accepted the request. Delivery is confirmed separately by webhook.',
    },
  },
  endpoints: [
    {
      // GET /api/email-logs/preview?template=OrderConfirmation → xem mẫu template với dữ liệu demo (chỉ admin)
      path: '/preview',
      method: 'get',
      handler: async (req) => {
        if (!isAdminUser(req)) return Response.json({ message: 'Không có quyền.' }, { status: 403 });
        const name = String(req.query?.template ?? 'CustomerNotification') as TemplateName;
        const Component = TEMPLATES[name] as unknown as { PreviewProps?: object } | undefined;
        if (!Component) return Response.json({ message: 'Không có template này.' }, { status: 404 });
        const { html } = await renderEmail(name, Component.PreviewProps ?? {});
        return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      },
    },
  ],
  access: {
    read: isAdmin,
    create: () => false,
    update: () => false,
    delete: isAdmin,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'to', type: 'email', required: true, index: true, label: { vi: 'Người nhận', en: 'To' }, admin: { width: '50%' } },
        { name: 'event', type: 'select', required: true, index: true, options: EMAIL_EVENT_OPTIONS, label: { vi: 'Sự kiện', en: 'Event' }, admin: { width: '50%' } },
      ],
    },
    { name: 'subject', type: 'text', required: true, label: { vi: 'Tiêu đề', en: 'Subject' } },
    {
      name: 'related',
      type: 'relationship',
      relationTo: ['orders', 'leads', 'appointments'],
      label: { vi: 'Liên quan đến', en: 'Related to' },
    },
    {
      name: 'preview',
      type: 'ui',
      admin: { components: { Field: '/payload/components/EmailPreview#EmailPreview' } },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'queued',
      options: EMAIL_STATUS_OPTIONS,
      label: { vi: 'Trạng thái', en: 'Status' },
      admin: { position: 'sidebar', components: { Cell: '/payload/components/EmailStatusCell#EmailStatusCell' } },
    },
    {
      name: 'provider',
      type: 'select',
      options: [
        { value: 'resend', label: 'Resend' },
        { value: 'mock', label: { vi: 'Mock (giả lập)', en: 'Mock' } },
      ],
      label: { vi: 'Kênh gửi', en: 'Provider' },
      admin: { position: 'sidebar' },
    },
    { name: 'messageId', type: 'text', index: true, label: { vi: 'Mã email', en: 'Message ID' }, admin: { position: 'sidebar' } },
    { name: 'locale', type: 'select', options: ['vi', 'en'], defaultValue: 'vi', label: { vi: 'Ngôn ngữ', en: 'Locale' }, admin: { position: 'sidebar' } },
    { name: 'sentAt', type: 'date', label: { vi: 'Gửi lúc', en: 'Sent at' }, admin: { position: 'sidebar', ...dt } },
    { name: 'deliveredAt', type: 'date', label: { vi: 'Đến hộp thư lúc', en: 'Delivered at' }, admin: { position: 'sidebar', ...dt } },
    { name: 'openedAt', type: 'date', label: { vi: 'Mở lần đầu lúc', en: 'First opened at' }, admin: { position: 'sidebar', ...dt } },
    { name: 'openCount', type: 'number', defaultValue: 0, label: { vi: 'Số lần mở', en: 'Opens' }, admin: { position: 'sidebar' } },
    { name: 'clickedAt', type: 'date', label: { vi: 'Bấm link lần đầu lúc', en: 'First clicked at' }, admin: { position: 'sidebar', ...dt } },
    { name: 'clickCount', type: 'number', defaultValue: 0, label: { vi: 'Số lần bấm link', en: 'Clicks' }, admin: { position: 'sidebar' } },
    { name: 'bouncedAt', type: 'date', label: { vi: 'Bị trả về lúc', en: 'Bounced at' }, admin: { position: 'sidebar', ...dt } },
    {
      name: 'error',
      type: 'textarea',
      label: { vi: 'Lỗi / lý do bounce', en: 'Error / bounce reason' },
      admin: { condition: (data) => Boolean(data?.error) },
    },
    { name: 'attempts', type: 'number', defaultValue: 0, label: { vi: 'Số lần thử gửi', en: 'Attempts' }, admin: { position: 'sidebar' } },
    { name: 'triggeredBy', type: 'relationship', relationTo: 'users', label: { vi: 'Thao tác bởi', en: 'Triggered by' }, admin: { position: 'sidebar' } },
    {
      name: 'events',
      type: 'array',
      label: { vi: 'Diễn biến (webhook Resend)', en: 'Timeline (Resend webhooks)' },
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'type', type: 'text', label: { vi: 'Sự kiện', en: 'Event' } },
            { name: 'at', type: 'date', label: { vi: 'Lúc', en: 'At' }, admin: dt },
            { name: 'webhookId', type: 'text', label: 'Webhook ID' },
          ],
        },
        { name: 'detail', type: 'json', label: { vi: 'Chi tiết', en: 'Detail' } },
      ],
    },
    // Dữ liệu để render lại / gửi lại (ẩn khỏi form).
    { name: 'from', type: 'text', admin: { hidden: true } },
    { name: 'replyTo', type: 'text', admin: { hidden: true } },
    { name: 'template', type: 'text', admin: { hidden: true } },
    { name: 'props', type: 'json', admin: { hidden: true } },
    { name: 'html', type: 'textarea', admin: { hidden: true } },
  ],
};
