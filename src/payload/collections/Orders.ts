import { moneyComponents } from '../fields/money';
import { APIError, type CollectionBeforeChangeHook, type CollectionConfig } from 'payload';
import { checkLeadScope } from '../hooks/appointmentLead';
import { amount, lineAmount, lockedOrder, orderAmount } from '../../lib/orders/totals';
import { adminFieldOnly, adminOrAssigned, isAdmin, isAdminUser, isLoggedIn } from '../access';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';
import { normalizePhone, staffFilter, validateVnPhone } from './Leads';
import { orderEmails } from '../email/hooks';
import { popularityAfterChange, popularityAfterDelete } from '../hooks/productPopularity';
import { customerLanguageField } from '../email/fields';
import { orderStatusAndStockBeforeChange, orderStockAfterDelete } from '../hooks/orderStock';
import { autoAssignBeforeChange } from '../hooks/autoAssign';

type Variant = { code?: string | null; price?: number | null; salePrice?: number | null };
type Product = { name?: string | null; price?: number | null; salePrice?: number | null; variants?: Variant[] | null };
type Item = {
  product?: unknown;
  variantCode?: string | null;
  description?: string | null;
  quantity?: number | null;
  unitPrice?: number | null;
  lineTotal?: number | null;
  [key: string]: unknown;
};

const relId = (v: unknown) =>
  v && typeof v === 'object' && 'id' in v ? (v as { id: number | string }).id : (v as number | string | null | undefined);
const itemSignature = (item: Item) => JSON.stringify([
  item.id, String(relId(item.product) ?? ''), item.variantCode || '', item.description || '', item.quantity, item.unitPrice,
]);
const isEmpty = (v: unknown) => v === null || v === undefined || v === '';

// LF-YYMMDD-XXXX theo giờ Việt Nam.
function generateOrderNumber() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0');
  return `LF-${get('year')}${get('month')}${get('day')}-${rand}`;
}

const orderBeforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  const admin = isAdminUser(req);

  // Số điện thoại lưu dạng chuẩn (0902317767) như lead / lịch hẹn / đơn từ website,
  // để tìm theo SĐT trong danh sách và tự giao lại đúng người phụ trách cũ.
  if (data.customer?.phone) data.customer = { ...data.customer, phone: normalizePhone(data.customer.phone) };

  // Mã đơn: tự sinh khi tạo, không cho sửa.
  if (operation === 'create') {
    let orderNumber = generateOrderNumber();
    for (let i = 0; i < 5; i++) {
      const { totalDocs } = await req.payload.count({
        collection: 'orders',
        where: { orderNumber: { equals: orderNumber } },
        overrideAccess: true,
        req,
      });
      if (!totalDocs) break;
      orderNumber = generateOrderNumber();
    }
    data.orderNumber = orderNumber;
    // Sale tạo đơn thì tự giao cho chính mình.
    if (req.user && !admin && !data.assignedTo) data.assignedTo = req.user.id;
  } else {
    data.orderNumber = originalDoc?.orderNumber;
  }

  // Dòng hàng: điền đơn giá từ sản phẩm nếu trống, tính thành tiền.
  // Cập nhật một phần (vd. sửa hàng loạt trạng thái trong danh sách) không gửi `items` → giữ dòng hàng cũ,
  // tránh xoá trắng đơn (và tránh hoàn kho nhầm ở hook tồn kho).
  const items: Item[] = Array.isArray(data.items) ? data.items : Array.isArray(originalDoc?.items) ? originalDoc.items.map((it: Item) => ({ ...it, product: relId(it.product) })) : [];
  const locked = operation === 'update' && lockedOrder(originalDoc?.status);
  if (locked) {
    const saved: Item[] = originalDoc?.items ?? [];
    if (items.length !== saved.length || items.some((item, i) => itemSignature(item) !== itemSignature(saved[i]))) {
      throw new APIError(req.i18n.language === 'en'
        ? 'Items on a cancelled or completed order are locked.'
        : 'Không thể sửa dòng hàng của đơn đã huỷ hoặc hoàn thành.', 400, undefined, true);
    }
  }
  let subtotal = 0;
  for (const item of items) {
    const productId = relId(item.product);
    if (!locked && productId && (isEmpty(item.unitPrice) || isEmpty(item.description))) {
      try {
        const product = (await req.payload.findByID({
          collection: 'products',
          id: productId,
          depth: 0,
          overrideAccess: true,
          req,
        })) as unknown as Product;
        if (isEmpty(item.unitPrice)) {
          const variant = item.variantCode
            ? product.variants?.find((v) => v.code === item.variantCode)
            : undefined;
          const price = variant
            ? variant.salePrice || variant.price || product.salePrice || product.price
            : product.salePrice || product.price;
          item.unitPrice = price ?? 0;
        }
        if (isEmpty(item.description) && product.name) {
          item.description = item.variantCode ? `${product.name} (${item.variantCode})` : product.name;
        }
      } catch (err) {
        req.payload.logger.warn({ err, msg: `Không tìm thấy sản phẩm ${productId}` });
      }
    }
    const qty = Math.max(1, amount(item.quantity) || 1);
    item.quantity = qty;
    item.unitPrice = amount(item.unitPrice);
    item.lineTotal = lineAmount(qty, item.unitPrice);
    subtotal += item.lineTotal;
  }
  data.items = items;
  const shippingFee = data.shippingFee === undefined ? originalDoc?.shippingFee : data.shippingFee;
  const discount = data.discount === undefined ? originalDoc?.discount : data.discount;
  data.total = orderAmount(subtotal, shippingFee, discount);

  // Xác nhận thanh toán: ghi lại ai xác nhận, lúc nào (không cho sửa tay).
  const wasConfirmed = originalDoc?.paymentStatus === 'confirmed';
  if (data.paymentStatus === 'confirmed' && !wasConfirmed) {
    data.paymentConfirmedBy = req.user?.id ?? null;
    data.paymentConfirmedAt = new Date().toISOString();
  } else {
    data.paymentConfirmedBy = relId(originalDoc?.paymentConfirmedBy) ?? null;
    data.paymentConfirmedAt = originalDoc?.paymentConfirmedAt ?? null;
  }

  return data;
};

const money = { vi: 'VNĐ', en: 'VND' };

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: {
    singular: { vi: 'Đơn hàng', en: 'Order' },
    plural: { vi: 'Đơn hàng', en: 'Orders' },
  },
  admin: {
    useAsTitle: 'orderNumber',
    group: { vi: 'Bán hàng', en: 'Sales' },
    defaultColumns: ['orderNumber', 'customer.name', 'total', 'paymentStatus', 'status', 'assignedTo', 'updatedBy', 'createdAt'],
    listSearchableFields: ['orderNumber', 'customer.name', 'customer.phone', 'transferReference'],
  },
  access: {
    read: adminOrAssigned,
    update: adminOrAssigned,
    create: isLoggedIn,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [checkLeadScope, orderBeforeChange, autoAssignBeforeChange('orders'), orderStatusAndStockBeforeChange],
    afterChange: [auditAfterChange, orderEmails, popularityAfterChange],
    afterDelete: [auditAfterDelete, orderStockAfterDelete, popularityAfterDelete],
  },
  fields: [
    {
      name: 'orderNumber',
      type: 'text',
      unique: true,
      index: true,
      label: { vi: 'Mã đơn', en: 'Order number' },
      admin: { readOnly: true, position: 'sidebar', description: { vi: 'Tự sinh khi lưu', en: 'Auto-generated' } },
    },
    { name: 'lead', type: 'relationship', relationTo: 'leads', label: { vi: 'Khách hàng tiềm năng', en: 'Lead' } },
    {
      name: 'customer',
      type: 'group',
      label: { vi: 'Khách hàng', en: 'Customer' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'name',
              type: 'text',
              required: true,
              label: { vi: 'Họ tên', en: 'Name' },
              admin: {
                // Tiêu đề cột trong danh sách: "Khách hàng" thay cho "Khách hàng > Họ tên" (form vẫn hiện "Họ tên").
                components: {
                  Label: {
                    path: '/payload/components/admin/ListColumnLabel#ListColumnLabel',
                    clientProps: { columnLabel: { vi: 'Khách hàng', en: 'Customer' } },
                  },
                },
              },
            },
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
        { name: 'address', type: 'textarea', label: { vi: 'Địa chỉ giao hàng', en: 'Shipping address' } },
      ],
    },
    {
      name: 'items',
      admin: { components: { Field: '/payload/components/admin/OrderFields#OrderItems' } },
      type: 'array',
      label: { vi: 'Sản phẩm', en: 'Items' },
      labels: { singular: { vi: 'Dòng hàng', en: 'Item' }, plural: { vi: 'Dòng hàng', en: 'Items' } },
      minRows: 1,
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'product', type: 'relationship', relationTo: 'products', label: { vi: 'Sản phẩm', en: 'Product' } },
            { name: 'variantCode', type: 'text', label: { vi: 'Mã biến thể', en: 'Variant code' } },
          ],
        },
        { name: 'description', type: 'text', label: { vi: 'Mô tả', en: 'Description' } },
        {
          type: 'row',
          fields: [
            { name: 'quantity', type: 'number', min: 1, defaultValue: 1, required: true, label: { vi: 'Số lượng', en: 'Quantity' } },
            {
              name: 'unitPrice',
              type: 'number',
              min: 0,
              label: { vi: `Đơn giá (${money.vi})`, en: `Unit price (${money.en})` },
              access: { create: adminFieldOnly, update: adminFieldOnly },
              admin: { components: moneyComponents, description: { vi: 'Để trống = lấy giá sản phẩm', en: 'Empty = product price' } },
            },
            {
              name: 'lineTotal',
              type: 'number',
              label: { vi: `Thành tiền (${money.vi})`, en: `Line total (${money.en})` },
              admin: { components: { ...moneyComponents, Field: '/payload/components/admin/OrderFields#OrderTotal' }, readOnly: true },
            },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'shippingFee',
          type: 'number',
          admin: { components: moneyComponents },
          min: 0,
          defaultValue: 0,
          label: { vi: `Phí vận chuyển (${money.vi})`, en: `Shipping fee (${money.en})` },
          access: { create: adminFieldOnly, update: adminFieldOnly },
        },
        {
          name: 'discount',
          type: 'number',
          admin: { components: moneyComponents },
          min: 0,
          defaultValue: 0,
          label: { vi: `Giảm giá (${money.vi})`, en: `Discount (${money.en})` },
          access: { create: adminFieldOnly, update: adminFieldOnly },
        },
        {
          name: 'total',
          type: 'number',
          label: { vi: `Tổng cộng (${money.vi})`, en: `Total (${money.en})` },
          admin: { components: { ...moneyComponents, Field: '/payload/components/admin/OrderFields#OrderTotal' }, readOnly: true },
        },
      ],
    },
    {
      name: 'paymentMethod',
      type: 'select',
      defaultValue: 'bank-transfer',
      label: { vi: 'Hình thức thanh toán', en: 'Payment method' },
      options: [
        { label: { vi: 'Chuyển khoản', en: 'Bank transfer' }, value: 'bank-transfer' },
        { label: { vi: 'Tiền mặt', en: 'Cash' }, value: 'cash' },
        { label: { vi: 'Thu hộ (COD)', en: 'Cash on delivery' }, value: 'cod' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'transferReference', type: 'text', label: { vi: 'Nội dung / mã chuyển khoản', en: 'Transfer reference' } },
        { name: 'transferProof', type: 'upload', relationTo: 'media', label: { vi: 'Ảnh chứng từ chuyển khoản', en: 'Transfer proof' } },
      ],
    },
    {
      name: 'paymentStatus',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      label: { vi: 'Thanh toán', en: 'Payment status' },
      options: [
        { label: { vi: 'Chờ xác nhận', en: 'Pending' }, value: 'pending' },
        { label: { vi: 'Đã xác nhận', en: 'Confirmed' }, value: 'confirmed' },
        { label: { vi: 'Đã hoàn tiền', en: 'Refunded' }, value: 'refunded' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'paymentConfirmedBy',
      type: 'relationship',
      relationTo: 'users',
      label: { vi: 'Người xác nhận thanh toán', en: 'Payment confirmed by' },
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'paymentConfirmedAt',
      type: 'date',
      label: { vi: 'Thời điểm xác nhận', en: 'Payment confirmed at' },
      admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm' } },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'new',
      label: { vi: 'Trạng thái đơn', en: 'Order status' },
      options: [
        { label: { vi: 'Mới', en: 'New' }, value: 'new' },
        { label: { vi: 'Đang xử lý', en: 'Processing' }, value: 'processing' },
        { label: { vi: 'Đang giao', en: 'Delivering' }, value: 'delivering' },
        { label: { vi: 'Hoàn thành', en: 'Completed' }, value: 'completed' },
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
    {
      name: 'source',
      type: 'select',
      defaultValue: 'admin',
      label: { vi: 'Nguồn đơn', en: 'Source' },
      options: [
        { label: { vi: 'Tạo trong admin', en: 'Admin' }, value: 'admin' },
        { label: { vi: 'Website (giỏ hàng)', en: 'Website (cart)' }, value: 'website' },
      ],
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      // Khoá chống gửi trùng từ trang thanh toán (mỗi lần bấm "Đặt hàng" dùng một khoá). Chỉ hệ thống ghi.
      name: 'checkoutKey',
      type: 'text',
      unique: true,
      index: true,
      access: { create: () => false, update: () => false },
      admin: { hidden: true },
    },
    { name: 'notes', type: 'textarea', label: { vi: 'Ghi chú', en: 'Notes' } },
    {
      // Sổ tồn kho: số lượng đơn này ĐÃ trừ khỏi kho theo (sản phẩm, biến thể). Chỉ hook ghi
      // (src/payload/hooks/orderStock.ts luôn ghi đè giá trị gửi lên), dùng để hoàn kho đúng khi huỷ / sửa / xoá đơn.
      name: 'stockLedger',
      type: 'json',
      admin: { hidden: true, readOnly: true },
    },
  ],
};
