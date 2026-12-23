// Schema zod cho form thanh toán + API đặt hàng (dùng chung client & server).
import { z } from 'zod';
import { MAX_LINES, MAX_QTY_PER_LINE } from '../cart/pricing';
import { VN_MOBILE, normalizePhone } from '../phone';

export const PAYMENT_METHODS = ['cod', 'bank-transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Mã lỗi trường – client dịch sang VI/EN (src/lib/cart/i18n.ts). */
export type FieldErrorCode = 'required' | 'tooShort' | 'tooLong' | 'phone' | 'email' | 'payment';

const text = (min: number, max: number) =>
  z
    .string({ error: 'required' })
    .transform((s) => s.trim().replace(/\s+/g, ' '))
    .pipe(z.string().min(1, { error: 'required' }).min(min, { error: 'tooShort' }).max(max, { error: 'tooLong' }));

export const customerSchema = z.object({
  name: text(2, 100),
  phone: z
    .string({ error: 'required' })
    .transform(normalizePhone)
    .pipe(z.string().min(1, { error: 'required' }).regex(VN_MOBILE, { error: 'phone' })),
  email: z
    .string()
    .trim()
    .max(200, { error: 'tooLong' })
    .optional()
    .transform((v) => (v ? v.toLowerCase() : undefined))
    .pipe(z.union([z.undefined(), z.email({ error: 'email' })])),
  address: text(8, 500),
  note: z
    .string()
    .trim()
    .max(1000, { error: 'tooLong' })
    .optional()
    .transform((v) => v || undefined),
  paymentMethod: z.enum(PAYMENT_METHODS, { error: 'payment' }),
});

export type CustomerInput = z.input<typeof customerSchema>;
export type Customer = z.output<typeof customerSchema>;

export const lineSchema = z.object({
  productId: z.string().trim().min(1).max(64),
  variantCode: z.string().trim().max(64).nullish().transform((v) => v || null),
  qty: z.number().int().min(1).max(MAX_QTY_PER_LINE),
});

export const quoteSchema = z.object({
  lines: z.array(lineSchema).min(1).max(MAX_LINES),
  locale: z.enum(['vi', 'en']).default('vi'),
});

const destinationSchema = z.object({
  province: text(1, 80),
  district: text(1, 80),
  ward: text(1, 80),
  street: text(2, 240),
});

export const deliveryFormSchema = customerSchema.omit({ address: true }).extend(destinationSchema.shape);
export const deliveryAddress = (d: z.output<typeof destinationSchema>) =>
  [d.street, d.ward, d.district, d.province].join(', ');

export const checkoutSchema = customerSchema.extend({
  lines: z.array(lineSchema).min(1).max(MAX_LINES),
  locale: z.enum(['vi', 'en']).default('vi'),
  /** Khoá chống gửi trùng: mỗi lần mở trang thanh toán sinh một khoá ngẫu nhiên. */
  checkoutKey: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
  /** Tổng tiền khách đang thấy – server so với tổng tự tính để báo nếu giá vừa thay đổi. */
  destination: destinationSchema.optional(),
  expectedShippingFee: z.number().int().nonnegative().nullable().optional(),
  expectedTotal: z.number().int().min(0),
  /** Honeypot chống bot (ô ẩn, người thật để trống). */
  website: z.string().max(200).optional(),
}).transform((data) => data.destination ? { ...data, address: deliveryAddress(data.destination) } : data);

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

/** Lỗi zod → { field: code } (lấy lỗi đầu tiên của mỗi trường cấp 1). */
export function fieldErrors(error: z.ZodError): Record<string, FieldErrorCode> {
  const out: Record<string, FieldErrorCode> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '');
    if (!field || out[field]) continue;
    const msg = issue.message as FieldErrorCode;
    out[field] = (['required', 'tooShort', 'tooLong', 'phone', 'email', 'payment'] as const).includes(msg) ? msg : 'required';
  }
  return out;
}
