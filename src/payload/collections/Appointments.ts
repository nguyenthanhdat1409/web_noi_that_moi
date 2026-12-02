import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionConfig } from 'payload';
import { adminFieldOnly, adminOrAssigned, isAdmin, isAdminUser, isLoggedIn } from '../access';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';
import { autoAssignBeforeChange } from '../hooks/autoAssign';
import { normalizePhone, staffFilter, validateVnPhone } from './Leads';
import { appointmentEmails } from '../email/hooks';
import { customerLanguageField } from '../email/fields';

const relId = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? (v as { id: number | string }).id : (v as number | string | null | undefined));

const appointmentBeforeChange: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation === 'create' && req.user && !isAdminUser(req) && !data.assignedTo) data.assignedTo = req.user.id;
  if (data.phone) data.phone = normalizePhone(data.phone);
  return data;
};

// Khi lịch hẹn chuyển sang "Đã đến" thì cập nhật lead tương ứng.
const syncLeadVisited: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  const leadId = relId(doc.lead);
  if (doc.status === 'visited' && previousDoc?.status !== 'visited' && leadId) {
    try {
      await req.payload.update({
        collection: 'leads',
        id: leadId,
        data: { status: 'visited' },
        overrideAccess: true,
        req,
      });
    } catch (err) {
      req.payload.logger.error({ err, msg: `Không cập nhật được lead ${leadId}` });
    }
  }
  return doc;
};

export const Appointments: CollectionConfig = {
  slug: 'appointments',
  labels: {
    singular: { vi: 'Lịch hẹn', en: 'Appointment' },
    plural: { vi: 'Lịch hẹn', en: 'Appointments' },
  },
  admin: {
    useAsTitle: 'customerName',
    group: { vi: 'Bán hàng', en: 'Sales' },
    defaultColumns: ['customerName', 'phone', 'scheduledAt', 'status', 'assignedTo'],
    listSearchableFields: ['customerName', 'phone'],
  },
  defaultSort: '-scheduledAt',
  access: {
    read: adminOrAssigned,
    update: adminOrAssigned,
    create: isLoggedIn,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [appointmentBeforeChange, autoAssignBeforeChange('appointments')],
    afterChange: [syncLeadVisited, auditAfterChange, appointmentEmails],
    afterDelete: [auditAfterDelete],
  },
  fields: [
    { name: 'lead', type: 'relationship', relationTo: 'leads', label: { vi: 'Khách hàng tiềm năng', en: 'Lead' } },
    {
      type: 'row',
      fields: [
        { name: 'customerName', type: 'text', required: true, label: { vi: 'Tên khách', en: 'Customer name' } },
        {
          name: 'phone',
          type: 'text',
          required: true,
          label: { vi: 'Số điện thoại', en: 'Phone' },
          validate: (value: unknown) => validateVnPhone(value),
        },
        {
          name: 'email',
          type: 'email',
          label: { vi: 'Email', en: 'Email' },
          admin: { description: { vi: 'Trống = lấy email của lead', en: 'Empty = use lead email' } },
        },
      ],
    },
    {
      name: 'scheduledAt',
      type: 'date',
      required: true,
      label: { vi: 'Thời gian hẹn', en: 'Scheduled at' },
      admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm' } },
    },
    {
      type: 'row',
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products', label: { vi: 'Sản phẩm', en: 'Product' } },
        { name: 'productText', type: 'text', label: { vi: 'Sản phẩm (khách nhập)', en: 'Product (as typed)' } },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'scheduled',
      label: { vi: 'Trạng thái', en: 'Status' },
      options: [
        { label: { vi: 'Đã đặt', en: 'Scheduled' }, value: 'scheduled' },
        { label: { vi: 'Đã xác nhận', en: 'Confirmed' }, value: 'confirmed' },
        { label: { vi: 'Đã đến', en: 'Visited' }, value: 'visited' },
        { label: { vi: 'Không đến', en: 'No-show' }, value: 'no-show' },
        { label: { vi: 'Đã huỷ', en: 'Cancelled' }, value: 'cancelled' },
      ],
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
    { name: 'note', type: 'textarea', label: { vi: 'Ghi chú', en: 'Note' } },
  ],
};
