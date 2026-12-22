// Danh sách sự kiện gửi email. Mỗi sự kiện có một nhóm cấu hình (bật/tắt, tiêu đề, lời mở đầu) trong global "Cấu hình email".
export type EmailAudience = 'staff' | 'customer';

export type EmailEventDef = {
  /** Giá trị lưu ở lịch sử email. */
  slug: string;
  /** Tên nhóm field trong global email-settings. */
  key: EmailEventKey;
  audience: EmailAudience;
  label: { vi: string; en: string };
  /** Tiêu đề mặc định – hỗ trợ biến {orderNumber}, {name}, {status}, {time}. */
  subject: { vi: string; en: string };
  /** Lời mở đầu mặc định. */
  intro: { vi: string; en: string };
  placeholders: string;
};

export type EmailEventKey =
  | 'orderCreatedStaff'
  | 'orderCreatedCustomer'
  | 'orderStatusCustomer'
  | 'orderPaymentCustomer'
  | 'leadCreatedStaff'
  | 'leadCreatedCustomer'
  | 'appointmentCreatedStaff'
  | 'appointmentCreatedCustomer'
  | 'appointmentStatusCustomer'
  | 'assignedStaff';

export const EMAIL_EVENTS: EmailEventDef[] = [
  {
    slug: 'order.created.staff',
    key: 'orderCreatedStaff',
    audience: 'staff',
    label: { vi: 'Đơn hàng mới → báo Admin / Sale', en: 'New order → notify staff' },
    subject: { vi: 'Đơn hàng mới {orderNumber} – {name}', en: 'New order {orderNumber} – {name}' },
    intro: { vi: 'Có đơn hàng mới vừa được tạo. Vui lòng kiểm tra và liên hệ khách.', en: 'A new order has been created.' },
    placeholders: '{orderNumber}, {name}',
  },
  {
    slug: 'order.created.customer',
    key: 'orderCreatedCustomer',
    audience: 'customer',
    label: { vi: 'Đơn hàng mới → xác nhận cho khách', en: 'New order → customer confirmation' },
    subject: { vi: 'Xác nhận đơn hàng {orderNumber}', en: 'Order confirmation {orderNumber}' },
    intro: {
      vi: 'Chào {name},\n\nChúng tôi đã nhận được đơn hàng {orderNumber}. Nhân viên sẽ liên hệ trong thời gian sớm nhất để xác nhận và hẹn lịch giao.',
      en: 'Hi {name},\n\nWe have received your order {orderNumber}. Our team will contact you shortly to confirm and schedule delivery.',
    },
    placeholders: '{orderNumber}, {name}',
  },
  {
    slug: 'order.status.customer',
    key: 'orderStatusCustomer',
    audience: 'customer',
    label: { vi: 'Đổi trạng thái đơn → báo khách', en: 'Order status changed → notify customer' },
    subject: { vi: 'Đơn hàng {orderNumber}: {status}', en: 'Order {orderNumber}: {status}' },
    intro: {
      vi: 'Chào {name},\n\nĐơn hàng {orderNumber} của bạn đã chuyển sang trạng thái: {status}.',
      en: 'Hi {name},\n\nYour order {orderNumber} is now: {status}.',
    },
    placeholders: '{orderNumber}, {name}, {status}',
  },
  {
    slug: 'order.payment.customer',
    key: 'orderPaymentCustomer',
    audience: 'customer',
    label: { vi: 'Xác nhận thanh toán → báo khách', en: 'Payment confirmed → notify customer' },
    subject: { vi: 'Đã nhận thanh toán đơn {orderNumber}', en: 'Payment received for {orderNumber}' },
    intro: {
      vi: 'Chào {name},\n\nChúng tôi đã nhận được thanh toán cho đơn hàng {orderNumber}. Cảm ơn bạn!',
      en: 'Hi {name},\n\nWe have received your payment for order {orderNumber}. Thank you!',
    },
    placeholders: '{orderNumber}, {name}',
  },
  {
    slug: 'lead.created.staff',
    key: 'leadCreatedStaff',
    audience: 'staff',
    label: { vi: 'Lead mới (form website) → báo Admin / Sale', en: 'New lead → notify staff' },
    subject: { vi: 'Yêu cầu mới: {type} – {name}', en: 'New request: {type} – {name}' },
    intro: { vi: 'Có khách vừa gửi yêu cầu. Vui lòng liên hệ lại sớm.', en: 'A customer just sent a request.' },
    placeholders: '{name}, {type}',
  },
  {
    slug: 'lead.created.customer',
    key: 'leadCreatedCustomer',
    audience: 'customer',
    label: { vi: 'Lead mới → cảm ơn khách (nếu có email)', en: 'New lead → thank the customer' },
    subject: { vi: 'Chúng tôi đã nhận được yêu cầu của bạn', en: 'We have received your request' },
    intro: {
      vi: 'Chào {name},\n\nCảm ơn bạn đã liên hệ. Chúng tôi đã nhận được yêu cầu {type} và sẽ gọi lại cho bạn trong giờ làm việc.',
      en: 'Hi {name},\n\nThank you for contacting us. We have received your {type} request and will call you back during business hours.',
    },
    placeholders: '{name}, {type}',
  },
  {
    slug: 'appointment.created.staff',
    key: 'appointmentCreatedStaff',
    audience: 'staff',
    label: { vi: 'Lịch hẹn mới → báo Admin / Sale', en: 'New appointment → notify staff' },
    subject: { vi: 'Lịch hẹn mới {time} – {name}', en: 'New appointment {time} – {name}' },
    intro: { vi: 'Có lịch hẹn xem showroom mới.', en: 'A new showroom appointment was booked.' },
    placeholders: '{name}, {time}',
  },
  {
    slug: 'appointment.created.customer',
    key: 'appointmentCreatedCustomer',
    audience: 'customer',
    label: { vi: 'Lịch hẹn mới → báo khách', en: 'New appointment → notify customer' },
    subject: { vi: 'Đã nhận lịch hẹn xem showroom {time}', en: 'Showroom appointment received for {time}' },
    intro: {
      vi: 'Chào {name},\n\nChúng tôi đã nhận lịch hẹn xem showroom của bạn. Nhân viên sẽ gọi điện xác nhận trước giờ hẹn.',
      en: 'Hi {name},\n\nWe have received your showroom appointment. Our team will call to confirm.',
    },
    placeholders: '{name}, {time}',
  },
  {
    slug: 'appointment.status.customer',
    key: 'appointmentStatusCustomer',
    audience: 'customer',
    label: { vi: 'Xác nhận / huỷ lịch hẹn → báo khách', en: 'Appointment confirmed / cancelled → notify customer' },
    subject: { vi: 'Lịch hẹn {time}: {status}', en: 'Appointment {time}: {status}' },
    intro: {
      vi: 'Chào {name},\n\nLịch hẹn xem showroom lúc {time} của bạn: {status}.',
      en: 'Hi {name},\n\nYour showroom appointment at {time}: {status}.',
    },
    placeholders: '{name}, {time}, {status}',
  },
  {
    slug: 'assigned.staff',
    key: 'assignedStaff',
    audience: 'staff',
    label: { vi: 'Giao việc → báo Sale được giao', en: 'Assignment → notify assignee' },
    subject: { vi: 'Bạn được giao {entity}: {name}', en: 'You were assigned {entity}: {name}' },
    intro: { vi: 'Bạn vừa được giao phụ trách {entity} dưới đây.', en: 'You have been assigned the {entity} below.' },
    placeholders: '{entity}, {name}',
  },
];

export const TEST_EVENT = 'test';

export const EVENT_BY_KEY = Object.fromEntries(EMAIL_EVENTS.map((e) => [e.key, e])) as Record<EmailEventKey, EmailEventDef>;

export const EMAIL_EVENT_OPTIONS = [
  ...EMAIL_EVENTS.map((e) => ({ value: e.slug, label: e.label })),
  { value: TEST_EVENT, label: { vi: 'Email thử', en: 'Test email' } },
];

// Trạng thái email (theo webhook Resend). Thứ tự = tiến trình; bounced/complained/failed là trạng thái lỗi.
export const EMAIL_STATUS_OPTIONS = [
  { value: 'queued', label: { vi: 'Đang chờ gửi', en: 'Queued' } },
  { value: 'mock', label: { vi: 'Giả lập – chưa gửi', en: 'Mock – not sent' } },
  { value: 'sent', label: { vi: 'Đã gửi', en: 'Sent' } },
  { value: 'delivery_delayed', label: { vi: 'Chậm phát', en: 'Delayed' } },
  { value: 'delivered', label: { vi: 'Đã đến hộp thư', en: 'Delivered' } },
  { value: 'opened', label: { vi: 'Đã mở', en: 'Opened' } },
  { value: 'clicked', label: { vi: 'Đã bấm link', en: 'Clicked' } },
  { value: 'bounced', label: { vi: 'Bị trả về (bounce)', en: 'Bounced' } },
  { value: 'complained', label: { vi: 'Bị báo spam', en: 'Complained' } },
  { value: 'failed', label: { vi: 'Gửi lỗi', en: 'Failed' } },
  { value: 'skipped', label: { vi: 'Bỏ qua', en: 'Skipped' } },
];
export type EmailStatus = (typeof EMAIL_STATUS_OPTIONS)[number]['value'];

export const STATUS_RANK: Record<string, number> = {
  queued: 0,
  sent: 1,
  delivery_delayed: 2,
  delivered: 3,
  opened: 4,
  clicked: 5,
};
export const ERROR_STATUSES = new Set(['bounced', 'complained', 'failed']);
