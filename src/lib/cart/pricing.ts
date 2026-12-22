// Logic tính tiền & tồn kho của giỏ hàng – thuần TypeScript, dùng chung cho client (hiển thị) và server
// (API báo giá / đặt hàng). Server LUÔN tính lại bằng dữ liệu từ Payload, không tin giá client gửi lên.
import { canBuyDirect, type PriceInput } from '../priceMode';
import { variantPriceParts } from '../product';

/** Giới hạn mỗi dòng hàng / số dòng trong giỏ (chống spam, đơn nội thất hiếm khi vượt). */
export const MAX_QTY_PER_LINE = 20;
export const MAX_LINES = 30;

export type PricingVariant = {
  code: string;
  size?: string;
  color?: string;
  material?: string;
  price?: number | null;
  salePrice?: number | null;
  inStock: boolean;
  /** Tồn kho; null/undefined = không theo dõi số lượng. */
  stock?: number | null;
  image?: string;
};

export type PricingProduct = Omit<PriceInput, 'variants'> & {
  id: string;
  name: string;
  slug: string;
  code: string;
  price?: number | null;
  salePrice?: number | null;
  stock?: number | null;
  image?: string;
  variants: PricingVariant[];
};

export type LineInput = { productId: string; variantCode?: string | null; qty: number };

export type LineError =
  | 'not-found'
  | 'variant-required'
  | 'variant-not-found'
  | 'no-price'
  | 'out-of-stock'
  | 'insufficient-stock';

export type PricedLine = {
  key: string;
  productId: string;
  variantCode: string | null;
  qty: number;
  name: string;
  slug: string;
  code: string;
  image: string;
  variantLabel: string;
  unitPrice: number;
  /** Giá gốc (bị gạch) khi đang khuyến mãi. */
  wasPrice?: number;
  lineTotal: number;
  /** Số lượng tối đa có thể đặt (0 = hết hàng). */
  maxQty: number;
  error?: LineError;
};

export type CartTotals = { itemCount: number; subtotal: number; shippingFee: number; total: number };

export const lineKey = (productId: string, variantCode?: string | null) => `${productId}::${variantCode || ''}`;

const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Số lượng tối đa đặt được cho sản phẩm / biến thể (0 = hết hàng). */
export function maxOrderable(product: Pick<PricingProduct, 'stock'>, variant?: Pick<PricingVariant, 'inStock' | 'stock'> | null): number {
  if (variant) {
    if (variant.inStock === false) return 0;
    return isCount(variant.stock) ? Math.max(0, Math.min(Math.floor(variant.stock), MAX_QTY_PER_LINE)) : MAX_QTY_PER_LINE;
  }
  return isCount(product.stock) ? Math.max(0, Math.min(Math.floor(product.stock), MAX_QTY_PER_LINE)) : MAX_QTY_PER_LINE;
}

/** "Màu: Nâu trầm · 1m8" – nhãn biến thể hiển thị trong giỏ. */
export const variantLabel = (v?: Pick<PricingVariant, 'size' | 'color' | 'material'> | null) =>
  v ? [v.color, v.size, v.material].filter(Boolean).join(' · ') : '';

/** Đơn giá đang bán (khuyến mãi nếu có) của sản phẩm / biến thể. undefined = "Liên hệ". */
export function unitPriceOf(product: PricingProduct, variant?: PricingVariant | null) {
  return variantPriceParts(product, variant);
}

/** Gộp các dòng trùng sản phẩm + biến thể (client có thể gửi trùng). Giữ thứ tự xuất hiện đầu tiên. */
export function mergeLines(lines: LineInput[]): LineInput[] {
  const map = new Map<string, LineInput>();
  for (const l of lines) {
    const key = lineKey(l.productId, l.variantCode);
    const cur = map.get(key);
    if (cur) cur.qty += l.qty;
    else map.set(key, { productId: l.productId, variantCode: l.variantCode || null, qty: l.qty });
  }
  return [...map.values()];
}

/**
 * Tính giá từng dòng từ dữ liệu sản phẩm (server: lấy từ Payload). Dòng lỗi vẫn trả về (kèm `error`)
 * để giao diện báo cho khách; dòng lỗi không được cộng vào tổng.
 */
export function priceLines(inputs: LineInput[], products: Map<string, PricingProduct>): PricedLine[] {
  return mergeLines(inputs).map((input) => {
    const product = products.get(input.productId);
    const base = {
      key: lineKey(input.productId, input.variantCode),
      productId: input.productId,
      variantCode: input.variantCode || null,
      qty: input.qty,
    };
    if (!product) {
      return { ...base, name: '', slug: '', code: '', image: '', variantLabel: '', unitPrice: 0, lineTotal: 0, maxQty: 0, error: 'not-found' as const };
    }
    const variant = input.variantCode ? product.variants.find((v) => v.code === input.variantCode) ?? null : null;
    const common = {
      ...base,
      name: product.name,
      slug: product.slug,
      code: variant?.code || product.code,
      image: variant?.image || product.image || '',
      variantLabel: variantLabel(variant),
    };
    const fail = (error: LineError, maxQty = 0) => ({ ...common, unitPrice: 0, lineTotal: 0, maxQty, error });

    if (input.variantCode && !variant) return fail('variant-not-found');
    if (!input.variantCode && product.variants.length > 0) return fail('variant-required');

    if (!canBuyDirect(product)) return fail('no-price');
    if (product.priceType === 'range' && !(variant?.price && variant.price > 0)) return fail('no-price');
    const { now, was } = unitPriceOf(product, variant);
    if (now === undefined) return fail('no-price');

    const maxQty = maxOrderable(product, variant);
    const priced = { ...common, unitPrice: now, ...(was !== undefined ? { wasPrice: was } : {}), maxQty };
    if (maxQty <= 0) return { ...priced, lineTotal: 0, error: 'out-of-stock' as const };
    if (input.qty > maxQty) return { ...priced, lineTotal: 0, error: 'insufficient-stock' as const };
    return { ...priced, lineTotal: now * input.qty };
  });
}

/** Tổng tiền: chỉ cộng các dòng hợp lệ. Phí vận chuyển = 0 (nhân viên báo sau khi xác nhận đơn). */
export function computeTotals(lines: Pick<PricedLine, 'qty' | 'unitPrice' | 'error'>[], shippingFee = 0): CartTotals {
  let itemCount = 0;
  let subtotal = 0;
  for (const l of lines) {
    if (l.error) continue;
    itemCount += l.qty;
    subtotal += Math.round(l.unitPrice) * l.qty;
  }
  return { itemCount, subtotal, shippingFee, total: subtotal + shippingFee };
}
