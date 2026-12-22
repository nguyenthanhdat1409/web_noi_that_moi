// Quy tắc chung cho form, Excel, catalogue và bước tính lại đơn trên server.
type Amount = number | null;
type Prices = { price?: Amount; salePrice?: Amount };
export type PriceInput = Prices & {
  priceType?: string | null;
  availability?: string | null;
  priceFrom?: Amount;
  priceTo?: Amount;
  variants?: Prices[] | null;
};
export type PriceType = 'contact' | 'fixed' | 'range';
const valid = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

function effective(row: Prices, parent?: Prices) {
  const base = valid(row.price) ? row.price : parent?.price;
  const discount = row.salePrice ?? (valid(row.price) ? undefined : parent?.salePrice);
  if (!valid(base)) return undefined;
  return valid(discount) && discount < base ? discount : base;
}

export function priceMode(p: PriceInput): PriceType {
  if (p.priceType === 'fixed' || p.priceType === 'range' || p.priceType === 'contact') return p.priceType;
  const prices = new Set(p.variants?.map((v) => effective(v, p)).filter(valid));
  if (prices.size > 1) return 'range';
  return prices.size || valid(p.price) ? 'fixed' : 'contact';
}

export function priceBounds(p: PriceInput): { min?: number; max?: number } {
  const mode = priceMode(p);
  if (mode === 'contact') return {};
  if (mode === 'range' && !p.variants?.some((v) => valid(v.price))) {
    return valid(p.priceFrom) && valid(p.priceTo) && p.priceTo > p.priceFrom ? { min: p.priceFrom, max: p.priceTo } : {};
  }
  const prices = p.variants?.length ? p.variants.map((v) => effective(v, p)).filter(valid) : [effective(p)].filter(valid);
  return prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : {};
}

export function canBuyDirect(p: PriceInput): boolean {
  if (p.availability === 'made-to-order' || priceMode(p) === 'contact') return false;
  if (priceMode(p) === 'range' && !p.variants?.some((v) => valid(v.price))) return false;
  return priceBounds(p).min !== undefined;
}

export function validateProductPrice(p: PriceInput): string | undefined {
  const mode = priceMode(p);
  const badSale = (row: Prices, fallback?: Amount) =>
    row.salePrice != null && !(valid(row.salePrice) && valid(row.price ?? fallback) && row.salePrice < (row.price ?? fallback ?? 0));
  const error = 'Giá khuyến mãi phải nhỏ hơn giá gốc và lớn hơn 0.';
  if (mode === 'contact' && p.priceType === 'contact') return;
  if (mode !== 'range' && badSale(p)) return error;
  for (const [i, v] of (p.variants ?? []).entries()) {
    if (badSale(v, mode === 'range' ? null : p.price)) return `Biến thể ${i + 1}: ${error}`;
  }
  if (mode === 'fixed' && !valid(p.price) && !p.variants?.every((v) => valid(v.price))) return 'Giá bán phải lớn hơn 0.';
  if (mode === 'fixed' && !valid(p.price) && !p.variants?.length) return 'Giá bán phải lớn hơn 0.';
  if (mode === 'range') {
    if (p.variants?.some((v) => valid(v.price))) {
      if (p.variants.some((v) => !valid(v.price))) return 'Vui lòng nhập giá cho từng biến thể.';
    } else if (!valid(p.priceFrom) || !valid(p.priceTo) || p.priceTo <= p.priceFrom) return 'Giá đến phải lớn hơn giá từ và giá từ phải lớn hơn 0.';
  }
}
