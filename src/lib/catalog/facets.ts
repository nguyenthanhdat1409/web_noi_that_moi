// Thuộc tính có cấu trúc của sản phẩm dùng cho bộ lọc (chất liệu, màu, nhóm kích thước) + chuẩn hoá chữ tìm kiếm.
// Thuần TypeScript: dùng chung cho Payload (options của field select), server (query) và client (nhãn bộ lọc).
import type { Locale } from '../i18n/config';

export type FacetOption = { value: string; vi: string; en: string; hex?: string };

/** Chất liệu chính (select nhiều giá trị trên sản phẩm, một giá trị trên biến thể). */
export const MATERIALS: readonly FacetOption[] = [
  { value: 'go-go-do', vi: 'Gỗ gõ đỏ', en: 'Red padauk' },
  { value: 'go-cam-xe', vi: 'Gỗ căm xe', en: 'Burmese ironwood (cam xe)' },
  { value: 'go-huong', vi: 'Gỗ hương', en: 'Rosewood (huong)' },
  { value: 'go-oc-cho', vi: 'Gỗ óc chó', en: 'Walnut' },
  { value: 'go-soi', vi: 'Gỗ sồi', en: 'Oak' },
  { value: 'go-teak', vi: 'Gỗ teak', en: 'Teak' },
  { value: 'go-thong', vi: 'Gỗ thông', en: 'Pine' },
  { value: 'go-tu-nhien-khac', vi: 'Gỗ tự nhiên khác', en: 'Other solid wood' },
  { value: 'may-tre', vi: 'Mây, tre', en: 'Rattan & bamboo' },
  { value: 'vai', vi: 'Vải bọc', en: 'Upholstery fabric' },
  { value: 'nhung', vi: 'Nhung', en: 'Velvet' },
  { value: 'da', vi: 'Da', en: 'Leather' },
  { value: 'gom-su', vi: 'Gốm sứ', en: 'Ceramic' },
  { value: 'kim-loai', vi: 'Kim loại, đồng', en: 'Metal & brass' },
  { value: 'da-marble', vi: 'Đá, marble', en: 'Stone & marble' },
  { value: 'kinh', vi: 'Kính', en: 'Glass' },
];

/** Nhóm màu (để lọc; tên màu chi tiết vẫn ở field "Màu sắc" dạng chữ của biến thể). */
export const COLORS: readonly FacetOption[] = [
  { value: 'go-tu-nhien', vi: 'Màu gỗ tự nhiên', en: 'Natural wood', hex: '#C8A27A' },
  { value: 'nau-tram', vi: 'Nâu trầm', en: 'Dark brown', hex: '#5A3A24' },
  { value: 'nau-do', vi: 'Nâu đỏ', en: 'Reddish brown', hex: '#7B3B26' },
  { value: 'den', vi: 'Đen', en: 'Black', hex: '#1E1B18' },
  { value: 'trang-kem', vi: 'Trắng, kem', en: 'White & cream', hex: '#F3ECE1' },
  { value: 'xam', vi: 'Xám', en: 'Grey', hex: '#9A958E' },
  { value: 'xanh-la', vi: 'Xanh lá, xanh rêu', en: 'Green', hex: '#4E6B4A' },
  { value: 'xanh-duong', vi: 'Xanh dương', en: 'Blue', hex: '#3D5A80' },
  { value: 'do-cam', vi: 'Đỏ, cam', en: 'Red & orange', hex: '#B5532F' },
  { value: 'vang', vi: 'Vàng, mù tạt', en: 'Yellow & mustard', hex: '#C9A15B' },
  { value: 'hong', vi: 'Hồng', en: 'Pink', hex: '#D4A5A5' },
];

/** Nhóm kích thước theo CHIỀU DÀI (cm), khoảng [min, max). */
export const SIZE_GROUPS = [
  { value: 's', min: 0, max: 100 },
  { value: 'm', min: 100, max: 160 },
  { value: 'l', min: 160, max: 220 },
  { value: 'xl', min: 220, max: undefined },
] as const;
export type SizeGroup = (typeof SIZE_GROUPS)[number]['value'];

export const MATERIAL_VALUES = MATERIALS.map((m) => m.value);
export const COLOR_VALUES = COLORS.map((c) => c.value);
export const SIZE_VALUES: string[] = SIZE_GROUPS.map((s) => s.value);

/** Options cho field select của Payload (nhãn song ngữ trong admin). */
export const payloadOptions = (opts: readonly FacetOption[]) => opts.map((o) => ({ value: o.value, label: { vi: o.vi, en: o.en } }));

export const facetLabel = (opts: readonly FacetOption[], value: string, locale: Locale) => {
  const o = opts.find((x) => x.value === value);
  return o ? o[locale] : value;
};

/** Nhóm kích thước của một chiều dài (cm). */
export function sizeGroupOf(lengthCm: number | null | undefined): SizeGroup | undefined {
  if (typeof lengthCm !== 'number' || !Number.isFinite(lengthCm) || lengthCm <= 0) return undefined;
  return SIZE_GROUPS.find((g) => lengthCm >= g.min && (g.max === undefined || lengthCm < g.max))?.value;
}

/**
 * Chuẩn hoá chữ để tìm kiếm không dấu: "Bàn Ăn Gỗ Đỏ – C852" → "ban an go do c852".
 * Dùng cả khi lưu (field ẩn searchText) và khi tìm, nên gõ có dấu / không dấu đều khớp.
 */
/**
 * Tên khách hay gõ → tên danh mục trên web (bug sheet STT 20: "Ghế đơn" = ghế thư giãn, ghế bành, armchair).
 * Chỉ áp khi tìm (không đổi searchText đã lưu), đã bỏ dấu.
 */
export const SEARCH_SYNONYMS: [alias: string, canonical: string][] = [
  ['ghe thu gian', 'ghe don'],
  ['ghe banh', 'ghe don'],
  ['ghe armchair', 'ghe don'],
  ['armchair', 'ghe don'],
];

/** Chuẩn hoá câu tìm kiếm rồi đổi tên khách hay gõ sang tên danh mục. */
export function normalizeQuery(input: string): string {
  let q = ` ${normalizeSearch(input)} `;
  for (const [alias, canonical] of SEARCH_SYNONYMS) q = q.replace(` ${alias} `, ` ${canonical} `);
  return q.trim();
}

export function normalizeSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}
