// Field "tính sẵn" của sản phẩm (lưu vào DB để lọc / sắp xếp bằng SQL có index):
// priceMin / priceMax / hasPrice (giá đang bán thấp – cao nhất của sản phẩm và biến thể),
// inStockAny (còn ít nhất một phiên bản bán được), searchText (chữ không dấu để tìm kiếm).
import { MATERIALS, COLORS, normalizeSearch } from './facets';
import { variantPriceParts } from '../product';

type Num = number | null | undefined;
export type DerivedInput = {
  availability?: string | null;
  price?: Num;
  salePrice?: Num;
  stock?: Num;
  variants?: { price?: Num; salePrice?: Num; inStock?: boolean | null; stock?: Num }[] | null;
};

export type Derived = { priceMin: number | null; priceMax: number | null; hasPrice: boolean; inStockAny: boolean; isNew: boolean; onSale: boolean };

const sellable = (inStock: boolean | null | undefined, stock: Num) => inStock !== false && (typeof stock !== 'number' || stock > 0);

export function computeDerived(doc: DerivedInput): Derived {
  const variants = Array.isArray(doc.variants) ? doc.variants : [];
  const prices = variants.length
    ? variants.map((v) => variantPriceParts(doc, v).now)
    : [variantPriceParts(doc).now];
  const valid = prices.filter((p): p is number => typeof p === 'number');
  // Sản phẩm có biến thể nhưng biến thể chưa nhập giá → dùng giá sản phẩm.
  const own = variantPriceParts(doc).now;
  if (!valid.length && own !== undefined) valid.push(own);
  return {
    priceMin: valid.length ? Math.min(...valid) : null,
    priceMax: valid.length ? Math.max(...valid) : null,
    hasPrice: valid.length > 0,
    inStockAny: variants.length ? variants.some((v) => sellable(v.inStock, v.stock)) : sellable(true, doc.stock),
    // Nhãn "Mới về" trên thẻ sản phẩm.
    isNew: doc.availability === 'new',
    // Cùng điều kiện với bộ lọc "Đang giảm giá" (src/lib/catalog/filters.ts): có giá KM ở sản phẩm hoặc biến thể.
    onSale: (typeof doc.salePrice === 'number' && doc.salePrice > 0) || variants.some((v) => typeof v.salePrice === 'number' && v.salePrice > 0),
  };
}

/** Ghép mọi thứ khách có thể gõ để tìm (tên VI/EN, mã sản phẩm + mã biến thể, danh mục, chất liệu, màu). */
export function buildSearchText(parts: {
  names: (string | null | undefined)[];
  codes: (string | null | undefined)[];
  categoryTitles?: (string | null | undefined)[];
  materials?: string[];
  colors?: string[];
  extra?: (string | null | undefined)[];
}): string {
  const labels = (values: string[] | undefined, opts: typeof MATERIALS) =>
    (values ?? []).flatMap((v) => {
      const o = opts.find((x) => x.value === v);
      return o ? [o.vi, o.en] : [];
    });
  const words = [
    ...parts.names,
    ...parts.codes,
    ...(parts.categoryTitles ?? []),
    ...labels(parts.materials, MATERIALS),
    ...labels(parts.colors, COLORS),
    ...(parts.extra ?? []),
  ]
    .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    .map(normalizeSearch);
  // Mã "c852" → thêm "852" để gõ phần số vẫn tìm được.
  const codeDigits = parts.codes.flatMap((c) => (c ? normalizeSearch(c).split(' ') : [])).map((w) => w.replace(/^[a-z]+(?=\d)/, ''));
  const uniq = [...new Set([...words.join(' ').split(' '), ...codeDigits].filter(Boolean))];
  // Bắt đầu bằng dấu cách: truy vấn khớp theo ĐẦU TỪ (contains " từ"), tránh "an" khớp giữa chữ "ban".
  return ` ${uniq.join(' ')}`.slice(0, 4000);
}
