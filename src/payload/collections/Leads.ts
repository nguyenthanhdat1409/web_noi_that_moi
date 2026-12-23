import type { CollectionBeforeChangeHook, CollectionConfig, Where } from 'payload';
import { adminFieldOnly, adminOrAssigned, isAdmin, isAdminUser, isLoggedIn } from '../access';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';
import { autoAssignBeforeChange } from '../hooks/autoAssign';
import { leadEmails } from '../email/hooks';
import { customerLanguageField } from '../email/fields';
import { VN_PHONE, normalizePhone } from '../../lib/phone';

// Số điện thoại Việt Nam: 10 số, bắt đầu bằng 0 (định nghĩa chung ở src/lib/phone.ts).
export { VN_PHONE, normalizePhone };
export const validateVnPhone = (value: unknown) => {
  if (!value) return 'Vui lòng nhập số điện thoại';
  return VN_PHONE.test(normalizePhone(value)) || 'Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0';
};

export const LEAD_STATUS_OPTIONS = [
  { label: { vi: 'Mới', en: 'New' }, value: 'new' },
  { label: { vi: 'Đã liên hệ', en: 'Contacted' }, value: 'contacted' },
  { label: { vi: 'Đã hẹn', en: 'Booked' }, value: 'booked' },
  { label: { vi: 'Đã đến showroom', en: 'Visited' }, value: 'visited' },
  { label: { vi: 'Đã chốt', en: 'Converted' }, value: 'converted' },
  { label: { vi: 'Đã huỷ', en: 'Dropped' }, value: 'dropped' },
];

// Chỉ cho chọn người phụ trách là admin hoặc sale.
export const staffFilter: Where = { roles: { in: ['sale', 'admin'] } };

type Row = { id?: string | null; [key: string]: unknown };
const relId = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? (v as { id: unknown }).id : v);

const leadBeforeChange: CollectionBeforeChangeHook = ({ data, originalDoc, operation, req }) => {
  const user = req.user;
  const admin = isAdminUser(req);
  const now = new Date().toISOString();

  // Sale tự tạo lead thì tự giao cho chính mình.
  if (operation === 'create' && user && !admin && !data.assignedTo) data.assignedTo = user.id;

  if (data.phone) data.phone = normalizePhone(data.phone);

  // Ghi chú: hàng mới tự gán author/createdAt; Sale không sửa/xoá được hàng cũ.
  if (Array.isArray(data.notes)) {
    const oldRows: Row[] = Array.isArray(originalDoc?.notes) ? originalDoc.notes : [];
    const oldById = new Map(oldRows.filter((r) => r.id).map((r) => [String(r.id), r]));
    const incoming = data.notes as Row[];
    const newRows = incoming
      .filter((r) => !r.id || !oldById.has(String(r.id)))
      .map((r) => ({ ...r, author: user?.id ?? null, createdAt: now }));
    if (admin) {
      data.notes = incoming.map((r) => {
        const old = r.id ? oldById.get(String(r.id)) : undefined;
        if (old) return { ...r, author: relId(old.author) ?? null, createdAt: old.createdAt ?? null };
        return { ...r, author: user?.id ?? null, createdAt: now };
      });
    } else {
      data.notes = [
        ...oldRows.map((r) => ({ ...r, author: relId(r.author) ?? null })),
        ...newRows,
      ];
    }
  }

  // Lịch sử trạng thái: không cho sửa tay, tự thêm khi trạng thái đổi.
  const history: Row[] = Array.isArray(originalDoc?.statusHistory)
    ? originalDoc.statusHistory.map((r: Row) => ({ ...r, by: relId(r.by) ?? null }))
    : [];
  const prevStatus = operation === 'create' ? null : (originalDoc?.status ?? null);
  const nextStatus = data.status ?? prevStatus;
  if (nextStatus && nextStatus !== prevStatus) {
    history.push({ from: prevStatus, to: nextStatus, by: user?.id ?? null, at: now });
  }
  data.statusHistory = history;

  return data;
};

export const Leads: CollectionConfig = {
  slug: 'leads',
  labels: {
    singular: { vi: 'Khách hàng tiềm năng', en: 'Lead' },
    plural: { vi: 'Khách hàng tiềm năng', en: 'Leads' },
  },
  admin: {
    useAsTitle: 'name',
    group: { vi: 'Bán hàng', en: 'Sales' },
    defaultColumns: ['name', 'phone', 'type', 'status', 'assignedTo', 'createdAt'],
    listSearchableFields: ['name', 'phone', 'email'],
  },
  access: {
    read: adminOrAssigned,
    update: adminOrAssigned,
    create: isLoggedIn,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [leadBeforeChange, autoAssignBeforeChange('leads')],
    afterChange: [auditAfterChange, leadEmails],
    afterDelete: [auditAfterDelete],
  },
  fields: [
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'consult',
      label: { vi: 'Loại yêu cầu', en: 'Type' },
      options: [
        { label: { vi: 'Tư vấn', en: 'Consultation' }, value: 'consult' },
        { label: { vi: 'Báo giá', en: 'Quote' }, value: 'quote' },
        { label: { vi: 'Đặt làm theo yêu cầu', en: 'Custom order' }, value: 'custom-order' },
        { label: { vi: 'Đặt lịch xem showroom', en: 'Showroom booking' }, value: 'showroom-booking' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, label: { vi: 'Họ tên', en: 'Name' } },
        {
          name: 'phone',
          type: 'text',
          required: true,
          label: { vi: 'Số điện thoại', en: 'Phone' },
          validate: (value: unknown) => validateVnPhone(value),
        },
        { name: 'email', type: 'email', label: { vi: 'Email', en: 'Email' } },
      ],
    },
    { name: 'message', type: 'textarea', label: { vi: 'Lời nhắn', en: 'Message' } },
    {
      type: 'row',
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products', label: { vi: 'Sản phẩm', en: 'Product' } },
        {
          name: 'productText',
          type: 'text',
          label: { vi: 'Sản phẩm (khách nhập)', en: 'Product (as typed)' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'preferredDate',
          type: 'date',
          label: { vi: 'Ngày mong muốn', en: 'Preferred date' },
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' } },
        },
        { name: 'preferredTime', type: 'text', label: { vi: 'Giờ mong muốn', en: 'Preferred time' } },
      ],
    },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'website',
      label: { vi: 'Nguồn', en: 'Source' },
      options: [
        { label: 'Website', value: 'website' },
        { label: 'Zalo', value: 'zalo' },
        { label: 'Facebook', value: 'facebook' },
        { label: { vi: 'Điện thoại', en: 'Phone' }, value: 'phone' },
        { label: { vi: 'Khách đến trực tiếp', en: 'Walk-in' }, value: 'walk-in' },
        { label: { vi: 'Khác', en: 'Other' }, value: 'other' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      label: { vi: 'Trạng thái', en: 'Status' },
      options: LEAD_STATUS_OPTIONS,
      admin: { position: 'sidebar' },
    },
    {
      name: 'assignedTo',
      type: 'relationship',
      relationTo: 'users',
      label: { vi: 'Người phụ trách', en: 'Assigned to' },
      filterOptions: staffFilter,
      access: { create: adminFieldOnly, update: adminFieldOnly },
      admin: { position: 'sidebar' },
    },
    customerLanguageField,
    {
      name: 'orders', type: 'join', collection: 'orders', on: 'lead', defaultSort: '-createdAt',
      label: { vi: 'Đơn hàng', en: 'Orders' },
      admin: { allowCreate: false, defaultColumns: ['orderNumber', 'createdAt', 'total', 'status'] },
    },
    {
      name: 'appointments', type: 'join', collection: 'appointments', on: 'lead', defaultSort: '-scheduledAt',
      label: { vi: 'Lịch hẹn', en: 'Appointments' },
      admin: { allowCreate: false, defaultColumns: ['scheduledAt', 'productText', 'status'] },
    },
    {
      name: 'notes',
      type: 'array',
      label: { vi: 'Ghi chú chăm sóc', en: 'Notes' },
      labels: { singular: { vi: 'Ghi chú', en: 'Note' }, plural: { vi: 'Ghi chú', en: 'Notes' } },
      admin: { description: { vi: 'Nhân viên chỉ thêm được ghi chú mới, không sửa/xoá ghi chú cũ.', en: 'Sales staff can only add new notes.' } },
      fields: [
        { name: 'note', type: 'textarea', required: true, label: { vi: 'Nội dung', en: 'Note' } },
        {
          type: 'row',
          fields: [
            { name: 'author', type: 'relationship', relationTo: 'users', label: { vi: 'Người ghi', en: 'Author' }, admin: { readOnly: true } },
            {
              name: 'createdAt',
              type: 'date',
              label: { vi: 'Thời gian', en: 'Created at' },
              admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm' } },
            },
          ],
        },
      ],
    },
    {
      name: 'statusHistory',
      type: 'array',
      label: { vi: 'Lịch sử trạng thái', en: 'Status history' },
      admin: { readOnly: true, initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'from', type: 'select', options: LEAD_STATUS_OPTIONS, label: { vi: 'Từ', en: 'From' } },
            { name: 'to', type: 'select', options: LEAD_STATUS_OPTIONS, label: { vi: 'Sang', en: 'To' } },
            { name: 'by', type: 'relationship', relationTo: 'users', label: { vi: 'Người đổi', en: 'By' } },
            {
              name: 'at',
              type: 'date',
              label: { vi: 'Lúc', en: 'At' },
              admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm' } },
            },
          ],
        },
      ],
    },
  ],
};
