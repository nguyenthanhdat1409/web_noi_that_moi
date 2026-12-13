// Kiểu dữ liệu & helper dùng chung cho trang quản lý sản phẩm (đọc từ REST API của Payload).

export type Media = {
  id?: string | number;
  url?: string | null;
  thumbnailURL?: string | null;
  alt?: string | null;
  filename?: string | null;
  width?: number | null;
  height?: number | null;
  mimeType?: string | null;
  sizes?: Record<string, { url?: string | null } | null | undefined> | null;
};

export type Rel = { id: string | number; title?: string | null } | string | number | null;

export type Variant = {
  id?: string;
  code?: string | null;
  size?: string | null;
  color?: string | null;
  material?: string | null;
  price?: number | null;
  salePrice?: number | null;
  inStock?: boolean | null;
  /** Tồn kho (để trống = không theo dõi). */
  stock?: number | null;
  image?: Media | number | string | null;
};

export type Product = {
  id: string | number;
  name?: string | null;
  code?: string | null;
  slug?: string | null;
  price?: number | null;
  salePrice?: number | null;
  availability?: string | null;
  featured?: boolean | null;
  sortOrder?: number | null;
  material?: string | null;
  shortDescription?: string | null;
  _status?: 'draft' | 'published' | null;
  featuredImage?: Media | number | string | null;
  gallery?: (Media | number | string | null)[] | null;
  categories?: Rel[] | null;
  collections?: Rel[] | null;
  specs?: { id?: string; label?: string | null; value?: string | null }[] | null;
  variants?: Variant[] | null;
  updatedAt?: string;
  createdAt?: string;
};

export type Opt = { value: string; label: string };

export const AVAILABILITY: Record<string, { label: string; tone: 'success' | 'info' | 'wood' }> = {
  'in-stock': { label: 'Có sẵn tại showroom', tone: 'success' },
  new: { label: 'Mới về', tone: 'info' },
  'made-to-order': { label: 'Nhận đặt làm', tone: 'wood' },
};

export const money = (n?: number | null) => (typeof n === 'number' ? new Intl.NumberFormat('vi-VN').format(n) + ' ₫' : '—');

/** URL ảnh từ media doc: ưu tiên cỡ yêu cầu → thumbnail → ảnh gốc. */
export function imageOf(m: Product['featuredImage'], size: 'card' | 'thumbnail' | 'large' = 'card'): string | null {
  if (!m || typeof m !== 'object') return null;
  if (m.mimeType && !m.mimeType.startsWith('image/')) return null;
  return m.sizes?.[size]?.url || (size !== 'thumbnail' ? m.sizes?.large?.url : null) || m.thumbnailURL || m.url || null;
}

/** Tình trạng kho suy ra từ biến thể: hết hàng = tắt cờ "Còn hàng" hoặc tồn kho (số lượng) = 0. */
export function stockState(p: Product): 'ok' | 'partial' | 'out' | 'none' {
  const vs = p.variants ?? [];
  if (!vs.length) return 'none';
  const out = vs.filter((v) => v.inStock === false || v.stock === 0).length;
  if (out === 0) return 'ok';
  return out === vs.length ? 'out' : 'partial';
}

export async function fetchJSON<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } });
  const json = (await res.json().catch(() => ({}))) as T & { errors?: { message?: string }[] };
  if (!res.ok) throw new Error(json?.errors?.[0]?.message || `Lỗi ${res.status}`);
  return json;
}

/**
 * Cập nhật nhiều sản phẩm theo id.
 * - Chỉ đổi trạng thái: PATCH /api/products (Xuất bản = ?draft=true với _status = published, như list view gốc).
 * - Đổi field khác (Nổi bật, Tình trạng, giá, thùng rác…): PATCH /api/products/quick-update – không làm sản phẩm
 *   đang bán bị chuyển thành nháp khi có bản nháp dở (src/payload/products/quickUpdate.ts).
 */
export async function patchProducts(ids: (string | number)[], data: Record<string, unknown>, locale: string): Promise<Product[]> {
  const keys = Object.keys(data);
  if (keys.length === 1 && keys[0] === '_status') {
    const p = new URLSearchParams({ depth: '1', locale });
    ids.forEach((id, i) => p.set(`where[id][in][${i}]`, String(id)));
    if (data._status === 'published') p.set('draft', 'true');
    const json = await fetchJSON<{ docs?: Product[]; errors?: { message?: string }[] }>(`/api/products?${p}`, { method: 'PATCH', body: JSON.stringify(data) });
    if (json.errors?.length && !json.docs?.length) throw new Error(json.errors[0]?.message || 'Không cập nhật được');
    return json.docs ?? [];
  }
  const json = await fetchJSON<{ docs?: Product[]; errors?: { message?: string }[] }>('/api/products/quick-update', {
    method: 'PATCH',
    body: JSON.stringify({ ids, data, locale }),
  });
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join('; ') || 'Không cập nhật được');
  return json.docs ?? [];
}
