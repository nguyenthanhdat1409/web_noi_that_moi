import type { FormState } from 'payload';

export const lockedOrder = (status: unknown) => status === 'completed' || status === 'cancelled';

export function amount(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}
export const lineAmount = (qty: unknown, price: unknown) => Math.max(1, amount(qty)) * amount(price);
export const orderAmount = (subtotal: number, shipping: unknown, discount: unknown) =>
  Math.max(0, subtotal + amount(shipping) - amount(discount));

export function liveAmount(fields: FormState, path: string) {
  const line = (prefix: string) => lineAmount(fields[`${prefix}.quantity`]?.value, fields[`${prefix}.unitPrice`]?.value);
  if (path !== 'total') return line(path.slice(0, path.lastIndexOf('.')));
  const subtotal = fields.items?.rows?.reduce((sum, _, i) => sum + line(`items.${i}`), 0) ?? 0;
  return orderAmount(subtotal, fields.shippingFee?.value, fields.discount?.value);
}
