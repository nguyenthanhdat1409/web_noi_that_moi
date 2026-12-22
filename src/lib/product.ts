// Kiểu dữ liệu & tiện ích sản phẩm dùng chung cho server lẫn client component (không import Payload ở đây).
import { priceBounds, priceMode, type PriceInput, type PriceType } from './priceMode';
import type { ProductCard, Status } from '@/data/home';

/** Định dạng tiền: 12500000 → "12.500.000₫". */
export const vnd = (v: number) => `${new Intl.NumberFormat('vi-VN').format(Math.round(v))}₫`;

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined);

/** Giá đang bán + giá gốc (khi có khuyến mãi thấp hơn giá gốc). */
export function priceParts(price?: number | null, salePrice?: number | null): { now?: number; was?: number } {
  const p = num(price);
  const s = num(salePrice);
  if (s !== undefined && (p === undefined || s < p)) return { now: s, was: p };
  return { now: p };
}

type Priced = { price?: number | null; salePrice?: number | null };

/**
 * Giá của biến thể: biến thể có giá riêng → dùng giá đó; chỉ có giá KM riêng → so với giá sản phẩm;
 * không có → kế thừa giá sản phẩm. Dùng chung cho trang chi tiết, giỏ hàng và API đặt hàng (server tính lại).
 */
export function variantPriceParts(p: Priced, v?: Priced | null): { now?: number; was?: number } {
  if (v && num(v.price) !== undefined) return priceParts(v.price, v.salePrice);
  if (v && num(v.salePrice) !== undefined) return priceParts(p.price, v.salePrice);
  return priceParts(p.price, p.salePrice);
}

/** Giá chung khi chưa chọn cỡ. Giá liên hệ không dùng lại giá cũ. */
export function displayPrice(p: PriceInput, variant?: Priced) {
  const mode = priceMode(p);
  if (mode === 'contact') return {};
  const { min, max } = priceBounds(p);
  if (min === undefined) return {};
  if (variant && (mode === 'fixed' || num(variant.price))) {
    const { now, was } = variantPriceParts(p, variant);
    if (now !== undefined) return { now, was, price: vnd(now) };
  }
  if (max !== undefined && max > min) return { price: `${vnd(min)} – ${vnd(max)}` };
  const base = variantPriceParts(p, p.variants?.[0]);
  return { price: vnd(min), now: min, was: mode === 'fixed' && base.now === min ? base.was : undefined };
}

type Inventory = { inStock?: boolean | null; stock?: number | null };
type StockProduct = Inventory & {
  availability?: string | null;
  inStockAny?: boolean | null;
  variants?: Inventory[] | null;
};

/** Ưu tiên tồn kho thực của phiên bản, chỉ dùng cờ tổng hợp nếu thiếu dữ liệu. */
export function isSoldOut(p: StockProduct, selected?: Inventory): boolean {
  if (p.availability === 'made-to-order') return false;
  const unavailable = (v: Inventory) => v.inStock === false || (typeof v.stock === 'number' && v.stock < 1);
  if (selected) return unavailable(selected);
  if (p.variants?.length) return p.variants.every(unavailable);
  return p.stock == null ? p.inStockAny === false : unavailable(p);
}

/** Ảnh tuyệt đối (CDN/S3) không qua tối ưu ảnh của Next để khỏi cần cấu hình remotePatterns. */
export const isRemote = (src: string) => /^https?:\/\//.test(src);

/** Thẻ sản phẩm (trang chủ, danh mục, sản phẩm liên quan). */
export type CardProduct = ProductCard & {
  /** Giá gốc (bị gạch) khi đang khuyến mãi. */
  oldPrice?: string;
  canBuyDirect?: boolean;
  /** Mã tình trạng: in-stock | new | made-to-order | sold-out. */
  availability?: string;
  /** object-position theo tiêu điểm ảnh (Thư viện media), vd "50% 30%"; không có = giữa. */
  imgPos?: string;
  /** Hết hàng: không còn phiên bản nào bán được (vẫn hiển thị, chỉ tắt nút mua). */
  soldOut?: boolean;
  /** Slug danh mục của sản phẩm + các danh mục cha (để lọc). */
  cats?: string[];
  /** % giảm so với giá gốc (nhãn "-N%" cạnh giá gạch ngang). */
  discount?: number;
  /** Có tuỳ chọn (kích thước / màu / gỗ…) → không có nút giỏ hàng trên danh sách, bấm thẻ để chọn. */
  hasOptions?: boolean;
  /** Kích thước "R × S × C cm" (Dài × Rộng/sâu × Cao), chỉ khi sản phẩm có số đo. */
  dims?: string;
};

/** % giảm, làm tròn; < 1% hoặc dữ liệu lạ → undefined. */
export function discountPct(now?: number, was?: number): number | undefined {
  if (now === undefined || was === undefined || !(was > now) || now < 0) return undefined;
  const pct = Math.round(((was - now) / was) * 100);
  return pct >= 1 && pct < 100 ? pct : undefined;
}

/** Số đo (cm) → "200 × 90 × 75 cm"; thiếu số nào thì bỏ số đó, không có số nào → undefined. */
export function dimsText(l?: unknown, w?: unknown, h?: unknown): string | undefined {
  const vals = [l, w, h].map((v) => (typeof v === 'number' && v > 0 ? String(Math.round(v * 10) / 10) : null)).filter(Boolean);
  return vals.length ? `${vals.join(' × ')} cm` : undefined;
}

export const STATUS_LABEL: Record<string, Status> = {
  'in-stock': 'Có sẵn tại showroom',
  new: 'Mới về',
  'made-to-order': 'Nhận đặt làm',
};
export const STATUS_CODE: Record<Status, string> = {
  'Có sẵn tại showroom': 'in-stock',
  'Mới về': 'new',
  'Nhận đặt làm': 'made-to-order',
};
export const STATUS_TONE: Record<Status, string> = {
  'Có sẵn tại showroom': 'tag-jade',
  'Mới về': 'tag-ink',
  'Nhận đặt làm': 'tag-terra',
};

export type ProductImage = { src: string; thumb: string; alt: string };
export type Measurements = { lengthCm?: number; widthCm?: number; heightCm?: number };
export type ProductVariantView = Measurements & {
  code: string;
  size?: string;
  color?: string;
  material?: string;
  price?: number;
  salePrice?: number;
  image?: ProductImage;
  inStock: boolean;
  /** Tồn kho (số lượng); undefined = không theo dõi. */
  stock?: number;
};
export type ProductDetailView = Measurements & {
  availability?: string;
  priceType?: PriceType;
  priceFrom?: number;
  priceTo?: number;
  id: string;
  slug: string;
  name: string;
  code: string;
  material: string;
  status: Status;
  price?: number;
  salePrice?: number;
  shortDescription?: string;
  images: ProductImage[];
  variants: ProductVariantView[];
  /** Tồn kho của sản phẩm không có biến thể; undefined = không theo dõi. */
  stock?: number;
};
