import { priceMode, validateProductPrice, type PriceInput } from '../../../lib/priceMode';
import type { Variant } from '../products/shared';

export type EditorProduct = Omit<PriceInput, 'variants'> & {
  name?: string;
  code?: string;
  featuredImage?: unknown;
  categories?: unknown[];
  variants?: Variant[] | null;
};

// Payload biểu diễn mảng rỗng bằng số 0 trong form, kể cả sau khi xoá dòng cuối.
export function editorProduct(data: Record<string, unknown>): EditorProduct {
  return { ...data, variants: Array.isArray(data.variants) ? data.variants : [] };
}

export const hasVariantPrice = (p: PriceInput) => Boolean(p.variants?.some((v) => (v.price ?? 0) > 0));

const codeKey = (value?: string | null) => value?.trim().toUpperCase();

export function showPriceField(product: PriceInput, name: string, variant = false) {
  const mode = priceMode(product);
  if (variant) return mode !== 'contact';
  if (name === 'priceFrom' || name === 'priceTo') return mode === 'range' && !hasVariantPrice(product);
  return mode === 'fixed';
}

export function validateVariantCode(value?: string | null, variants?: Variant[] | null) {
  const code = codeKey(value);
  if (!code) return 'Vui lòng nhập mã biến thể.';
  return (variants ?? []).filter((v) => codeKey(v.code) === code).length < 2 || 'Mã biến thể bị trùng.';
}

export function suggestCode(productCode: string, variants: Variant[], index: number) {
  const prefix = codeKey(productCode);
  if (!prefix) return '';
  const used = new Set(variants.map((v) => codeKey(v.code)));
  let suffix = index + 1;
  while (used.has(`${prefix}-${String(suffix).padStart(2, '0')}`)) suffix++;
  return `${prefix}-${String(suffix).padStart(2, '0')}`;
}

export function missingFields(p: EditorProduct) {
  const items: { path: string; label: string }[] = [];
  if (!p.name?.trim()) items.push({ path: 'name', label: 'Tên sản phẩm' });
  if (!p.code?.trim()) items.push({ path: 'code', label: 'Mã sản phẩm' });
  if (!p.featuredImage) items.push({ path: 'featuredImage', label: 'Ảnh đại diện' });
  const error = validateProductPrice(p);
  if (error) {
    const variant = error.startsWith('Biến thể') || (priceMode(p) === 'range' && hasVariantPrice(p));
    const path = variant ? 'variantTable' : priceMode(p) === 'range' ? 'priceFrom' : p.salePrice != null ? 'salePrice' : 'price';
    items.push({ path, label: error });
  }
  if (!p.categories?.length) items.push({ path: 'categories', label: 'Danh mục' });
  p.variants?.forEach((v, i) => {
    const message = validateVariantCode(v.code, p.variants);
    if (message !== true) items.push({ path: `variants.${i}.code`, label: `Biến thể ${i + 1} · ${message}` });
  });
  return items;
}
