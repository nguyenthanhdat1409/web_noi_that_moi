// Quy tắc chuyển trạng thái đơn hàng & thanh toán (thuần, dùng chung cho hook Payload và test).

export type OrderStatus = 'new' | 'processing' | 'delivering' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'confirmed' | 'refunded';

/**
 * Trạng thái đơn được phép chuyển tới (mọi vai trò). Giữ nguyên trạng thái luôn hợp lệ.
 * - Bán tại showroom có thể Mới → Hoàn thành ngay.
 * - Hoàn thành là trạng thái cuối. Đã huỷ chỉ Admin được mở lại (→ Mới), xem ADMIN_ONLY.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  new: ['processing', 'delivering', 'completed', 'cancelled'],
  processing: ['new', 'delivering', 'completed', 'cancelled'],
  delivering: ['processing', 'completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

/** Thanh toán: chỉ hoàn tiền khi đã xác nhận; Đã hoàn tiền là trạng thái cuối. */
export const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ['confirmed'],
  confirmed: ['refunded'],
  refunded: [],
};

/** Chỉ Admin: mở lại đơn đã huỷ / sửa nhầm "Hoàn thành", bỏ xác nhận thanh toán nhập nhầm. */
const ADMIN_ONLY_ORDER: [OrderStatus, OrderStatus][] = [
  ['cancelled', 'new'],
  ['completed', 'delivering'],
];
const ADMIN_ONLY_PAYMENT: [PaymentStatus, PaymentStatus][] = [['confirmed', 'pending']];

export const ORDER_LABEL: Record<OrderStatus, string> = {
  new: 'Mới',
  processing: 'Đang xử lý',
  delivering: 'Đang giao',
  completed: 'Hoàn thành',
  cancelled: 'Đã huỷ',
};
export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  refunded: 'Đã hoàn tiền',
};

const has = <T>(pairs: [T, T][], from: T, to: T) => pairs.some(([a, b]) => a === from && b === to);

export function canChangeOrderStatus(from: OrderStatus, to: OrderStatus, isAdmin: boolean): boolean {
  if (from === to) return true;
  if (ORDER_TRANSITIONS[from]?.includes(to)) return true;
  return isAdmin && has(ADMIN_ONLY_ORDER, from, to);
}

export function canChangePaymentStatus(from: PaymentStatus, to: PaymentStatus, isAdmin: boolean): boolean {
  if (from === to) return true;
  if (PAYMENT_TRANSITIONS[from]?.includes(to)) return true;
  return isAdmin && has(ADMIN_ONLY_PAYMENT, from, to);
}

/**
 * Kiểm tra một lần lưu đơn. Trả về thông báo lỗi tiếng Việt hoặc null nếu hợp lệ.
 * `prev` = undefined khi tạo mới: chỉ chặn tạo đơn ở trạng thái "Đã hoàn tiền" khi chưa từng xác nhận.
 */
export function validateOrderChange(
  prev: { status?: string | null; paymentStatus?: string | null } | undefined,
  next: { status?: string | null; paymentStatus?: string | null },
  isAdmin: boolean,
): string | null {
  const nStatus = (next.status ?? prev?.status ?? 'new') as OrderStatus;
  const nPay = (next.paymentStatus ?? prev?.paymentStatus ?? 'pending') as PaymentStatus;

  if (!prev) {
    if (nPay === 'refunded') return 'Không thể tạo đơn ở trạng thái "Đã hoàn tiền" khi chưa xác nhận thanh toán.';
    return null;
  }
  const pStatus = (prev.status ?? 'new') as OrderStatus;
  const pPay = (prev.paymentStatus ?? 'pending') as PaymentStatus;

  if (!canChangeOrderStatus(pStatus, nStatus, isAdmin)) {
    const hint = pStatus === 'completed' || pStatus === 'cancelled' ? ' Đơn đã kết thúc – liên hệ Admin nếu cần mở lại.' : '';
    return `Không thể chuyển đơn từ "${ORDER_LABEL[pStatus]}" sang "${ORDER_LABEL[nStatus]}".${hint}`;
  }
  if (!canChangePaymentStatus(pPay, nPay, isAdmin)) {
    if (nPay === 'refunded') return 'Chỉ hoàn tiền được cho đơn đã xác nhận thanh toán.';
    return `Không thể chuyển thanh toán từ "${PAYMENT_LABEL[pPay]}" sang "${PAYMENT_LABEL[nPay]}".`;
  }
  return null;
}
