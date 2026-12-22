import { normalizePhone, VN_PHONE } from '../phone';

export function lookupInput(raw: unknown) {
  if (!raw || typeof raw !== 'object') return null;
  const { phone, orderNumber } = raw as Record<string, unknown>;
  if (typeof phone !== 'string' || typeof orderNumber !== 'string' || phone.length > 32) return null;
  const normalized = normalizePhone(phone);
  const code = orderNumber.trim().toUpperCase();
  return VN_PHONE.test(normalized) && /^LF-\d{6}-[A-Z0-9]{4}$/.test(code) ? { phone: normalized, orderNumber: code } : null;
}

type LookupOrder = {
  orderNumber?: string | null;
  customer?: { phone?: string | null } | null;
  status?: string | null;
  paymentStatus?: string | null;
  items?: { quantity: number; product?: number | { name?: string | null; code?: string | null } | null }[] | null;
};

// Construct the public response explicitly. Never expose notes, free-form descriptions or contact information.
export function publicOrder(order: LookupOrder | undefined, input: NonNullable<ReturnType<typeof lookupInput>>) {
  if (!order || order.orderNumber !== input.orderNumber || normalizePhone(order.customer?.phone) !== input.phone) return null;
  return {
    status: order.status, paymentStatus: order.paymentStatus,
    items: order.items?.map(({ product, quantity }) => ({
      name: product && typeof product === 'object' ? product.name || product.code : null, quantity,
    })) ?? [],
  };
}
