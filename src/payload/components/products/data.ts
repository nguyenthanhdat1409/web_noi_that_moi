// Kiểu dữ liệu, gọi REST API có sẵn của Payload và các hàm suy ra trạng thái
// cho trang quản lý Sản phẩm. Không đổi schema: "tồn kho" được suy ra từ
// `availability` + `variants[].inStock` (schema không lưu số lượng).

export type MediaSize = { url?: string | null; width?: number | null; height?: number | null; filename?: string | null };
export type MediaDoc = {
  id: number | string;
  alt?: string | null;
  url?: string | null;
  filename?: string | null;
  mimeType?: string | null;
  prefix?: string | null;
  width?: number | null;
  height?: number | null;
  sizes?: { thumbnail?: MediaSize | null; card?: MediaSize | null; large?: MediaSize | null } | null;
};
export type Rel = { id: number | string; title?: string | null };
export type Variant = {
  id?: string | null;
  code?: string | null;
  size?: string | null;
  color?: string | null;
  material?: string | null;
  price?: number | null;
  salePrice?: number | null;
  inStock?: boolean | null;
  image?: MediaDoc | number | string | null;
};
export type Product = {
  id: number | string;
  name?: string | null;
  code?: string | null;
  slug?: string | null;
  price?: number | null;
  salePrice?: number | null;
  availability?: 'in-stock' | 'new' | 'made-to-order' | null;
  featured?: boolean | null;
  sortOrder?: number | null;
  _status?: 'draft' | 'published' | null;
  createdAt?: string;
  updatedAt?: string;
  featuredImage?: MediaDoc | number | string | null;
  gallery?: (MediaDoc | number | string)[] | null;
  categories?: (Rel | number | string)[] | null;
  collections?: (Rel | number | string)[] | null;
  variants?: Variant[] | null;
  material?: string | null;
  shortDescription?: string | null;
  description?: unknown;
  specs?: { id?: string | null; label?: string | null; value?: string | null }[] | null;
};

export type StockKey = 'in' | 'low' | 'out' | 'order';

export const STOCK_LABEL: Record<StockKey, string> = {
  in: 'Còn hàng',
  low: 'Sắp hết hàng',
  out: 'Hết hàng',
  order: 'Nhận đặt làm',
};

export const AVAILABILITY_LABEL: Record<string, string> = {
  'in-stock': 'Có sẵn tại showroom',
  new: 'Mới về',
  'made-to-order': 'Nhận đặt làm',
};

export function stockOf(p: Product): StockKey {
  const vs = p.variants ?? [];
  if (vs.length) {
    const n = vs.filter((v) => v.inStock !== false).length;
    if (n === 0) return 'out';
    if (n < vs.length) return 'low';
  }
  if (p.availability === 'made-to-order') return 'order';
  return 'in';
}

/** Dòng mô tả tồn kho hiển thị trên card / panel. */
export function stockText(p: Product): string {
  const vs = p.variants ?? [];
  if (vs.length) {
    const n = vs.filter((v) => v.inStock !== false).length;
    return `${n}/${vs.length} biến thể còn hàng`;
  }
  return AVAILABILITY_LABEL[p.availability ?? 'in-stock'] ?? 'Có sẵn';
}

const vndFmt = new Intl.NumberFormat('vi-VN');
export const vnd = (n: number) => `${vndFmt.format(n)} ₫`;
export const hasPrice = (n: unknown): n is number => typeof n === 'number' && n > 0;
/** Giá dùng để sắp xếp / lọc: giá khuyến mãi nếu có, không thì giá bán. */
export const effectivePrice = (p: Product) => (hasPrice(p.salePrice) ? p.salePrice : hasPrice(p.price) ? p.price : null);

export const asMedia = (m: unknown): MediaDoc | null => (m && typeof m === 'object' && 'id' in m ? (m as MediaDoc) : null);
export const asRel = (r: unknown): Rel | null => (r && typeof r === 'object' && 'id' in r ? (r as Rel) : null);

/** Ảnh đại diện + bộ ảnh, bỏ trùng, giữ thứ tự. */
export function productImages(p: Product): MediaDoc[] {
  const out: MediaDoc[] = [];
  const seen = new Set<string>();
  for (const m of [p.featuredImage, ...(p.gallery ?? [])]) {
    const doc = asMedia(m);
    if (!doc || seen.has(String(doc.id))) continue;
    if (doc.mimeType && !doc.mimeType.startsWith('image/')) continue;
    seen.add(String(doc.id));
    out.push(doc);
  }
  return out;
}

/** Lexical JSON → các đoạn văn bản thuần (chỉ để xem nhanh trong panel). */
export function lexicalToParagraphs(value: unknown): string[] {
  const root = (value as { root?: { children?: unknown[] } } | null)?.root;
  if (!root?.children) return [];
  const text = (node: unknown): string => {
    const n = node as { text?: string; children?: unknown[]; type?: string };
    if (typeof n.text === 'string') return n.text;
    if (n.type === 'linebreak') return '\n';
    return (n.children ?? []).map(text).join('');
  };
  const paras: string[] = [];
  for (const child of root.children) {
    const c = child as { type?: string; children?: unknown[] };
    if (c.type === 'list') {
      for (const li of c.children ?? []) paras.push(`• ${text(li)}`);
    } else {
      const t = text(child).trim();
      if (t) paras.push(t);
    }
  }
  return paras;
}

// ---------- REST ----------

const MEDIA_FIELDS = ['url', 'alt', 'filename', 'mimeType', 'prefix', 'width', 'height', 'sizes'];
const LIST_FIELDS = [
  'name',
  'code',
  'slug',
  'price',
  'salePrice',
  'availability',
  'featured',
  'sortOrder',
  '_status',
  'createdAt',
  'updatedAt',
  'featuredImage',
  'gallery',
  'categories',
  'collections',
  'variants',
];

function listQuery(locale: string, page: number, limit: number) {
  const p = new URLSearchParams({ depth: '1', draft: 'true', limit: String(limit), page: String(page), sort: 'sortOrder', locale });
  for (const f of LIST_FIELDS) p.append(`select[${f}]`, 'true');
  for (const f of MEDIA_FIELDS) p.append(`populate[media][${f}]`, 'true');
  p.append('populate[categories][title]', 'true');
  p.append('populate[product-collections][title]', 'true');
  return p.toString();
}

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: 'include', headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

type Page<T> = { docs: T[]; totalDocs: number; hasNextPage: boolean; page: number };

/** Tải toàn bộ sản phẩm (kể cả bản nháp, trừ thùng rác) theo trang 200 bản ghi. */
export async function loadAllProducts(locale: string, onPage?: (docs: Product[], total: number) => void): Promise<Product[]> {
  const all: Product[] = [];
  let page = 1;
  for (;;) {
    const res = await getJSON<Page<Product>>(`/api/products?${listQuery(locale, page, 200)}`);
    all.push(...res.docs);
    onPage?.(all.slice(), res.totalDocs);
    if (!res.hasNextPage || page >= 50) break;
    page += 1;
  }
  return all;
}

export async function loadProduct(id: Product['id'], locale: string): Promise<Product> {
  return getJSON<Product>(`/api/products/${id}?depth=1&draft=true&locale=${encodeURIComponent(locale)}`);
}

export async function loadCategories(locale: string): Promise<Rel[]> {
  const res = await getJSON<Page<Rel>>(`/api/categories?limit=300&depth=0&sort=title&select[title]=true&locale=${encodeURIComponent(locale)}`);
  return res.docs;
}

/**
 * Cập nhật 1 sản phẩm mà không làm mất bản nháp đang soạn:
 * - Sản phẩm đang xuất bản (không có nháp chờ) → lưu và giữ trạng thái xuất bản.
 * - Sản phẩm có bản nháp → lưu vào bản nháp (draft=true), chưa xuất bản.
 * `publish` / `unpublish` đổi trạng thái tường minh.
 */
export async function patchProduct(
  p: Pick<Product, 'id' | '_status'>,
  data: Record<string, unknown>,
  locale: string,
  mode: 'keep' | 'publish' | 'unpublish' = 'keep',
): Promise<Product> {
  const params = new URLSearchParams({ depth: '0', locale });
  let body: Record<string, unknown> = data;
  if (mode === 'publish') body = { ...data, _status: 'published' };
  else if (mode === 'unpublish') body = { ...data, _status: 'draft' };
  else if (p._status === 'draft') params.set('draft', 'true');
  else body = { ...data, _status: 'published' };

  const res = await fetch(`/api/products/${p.id}?${params}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { doc?: Product; errors?: { message?: string; data?: { errors?: { message?: string }[] } }[] };
  if (!res.ok) {
    const e = json.errors?.[0];
    throw new Error(e?.data?.errors?.[0]?.message || e?.message || `HTTP ${res.status}`);
  }
  return json.doc as Product;
}

/** Chuyển vào thùng rác (khôi phục được ở Sản phẩm → Thùng rác). */
export async function trashProduct(id: Product['id']): Promise<void> {
  const res = await fetch(`/api/products/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deletedAt: new Date().toISOString() }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
