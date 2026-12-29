import { COLUMNS } from './columns';

const titles = new Map<string, string>(COLUMNS.map(c => [c.key, c.header]));
titles.set('featuredImage', 'Ảnh đại diện');
titles.set('gallery', 'Ảnh bổ sung');
titles.set('_status', 'Trạng thái');
const labels: Record<string,string> = { fixed: 'Giá cụ thể', contact: 'Liên hệ', range: 'Khoảng giá', draft: 'Bản nháp', published: 'Đã xuất bản' };
type Doc = Record<string, unknown>;

function display(field: string, value: unknown): string {
  if (value == null || value === '') return '';
  if (Array.isArray(value)) return value.map(v => display(field, v)).join(', ');
  if (typeof value === 'object') {
    const spec = value as Doc;
    if (field === 'specs') return String(spec.label) + ': ' + String(spec.value);
    return String(spec.id ?? '');
  }
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (typeof value === 'number' && ['price', 'salePrice', 'priceFrom', 'priceTo'].includes(field)) return value.toLocaleString('vi-VN') + ' ₫';
  if (field === 'priceType' || field === '_status') return labels[String(value)] ?? String(value);
  return String(value);
}

export function changesFor(old: Doc | undefined, patch: Doc) {
  return Object.entries(patch).flatMap(([key, v]) => {
    if (key === 'slug' || key === 'code' || (old && key === '_status' && v === 'draft')) return [];
    const before = display(key, old?.[key]);
    const after = display(key, v);
    return before === after ? [] : [{ field: titles.get(key) ?? key, before, after }];
  });
}
