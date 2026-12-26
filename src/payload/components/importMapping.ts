import { COLUMNS, type ColumnKey } from '../import/columns';

export type Operation = 'create' | 'update' | 'price' | 'images' | 'upsert';
export type Mapping = Partial<Record<ColumnKey, number>>;
export type ProductRow = Partial<Record<ColumnKey, string>>;
export type Preset = { name: string; fields: ProductRow };

const priceKeys = new Set<ColumnKey>(['priceType', 'price', 'salePrice', 'priceFrom', 'priceTo']);

export function fieldsFor(operation: Operation) {
  return COLUMNS.filter(({ key }) => {
    if (key === 'code') return true;
    if (operation === 'price') return priceKeys.has(key);
    if (operation === 'images') return key === 'images';
    return true;
  });
}

export function importOptions(operation: Operation, publishMode: 'draft' | 'published') {
  const mode = operation === 'price' || operation === 'images' ? 'update' : operation;
  return { mode, operation, publishMode };
}

const normalize = (s: string) => s.toLowerCase().normalize('NFD')
  .replace(/đ/g, 'd').replace(/[\u0300-\u036f\s*_.()-]/g, '');

const aliases = new Map<string, ColumnKey>([
  ['sku', 'code'], ['masp', 'code'], ['mahang', 'code'], ['productcode', 'code'],
  ['tensp', 'name'], ['tenhang', 'name'], ['productname', 'name'],
  ['gia', 'price'], ['giaban', 'price'], ['dongia', 'price'], ['giakhuyenmai', 'salePrice'],
  ['giatuvnd', 'priceFrom'], ['giadenvnd', 'priceTo'], ['hinhanh', 'images'], ['image', 'images'],
]);
for (const { key, header } of COLUMNS) {
  aliases.set(normalize(header), key);
  aliases.set(normalize(key), key);
}

export function autoMap(headers: string[]): Mapping {
  const mapping: Mapping = {};
  const seen = new Set<ColumnKey>();
  headers.forEach((header, index) => {
    const key = aliases.get(normalize(header));
    if (!key) return;
    if (seen.has(key)) delete mapping[key]; // Ambiguous sources need an explicit choice.
    else mapping[key] = index;
    seen.add(key);
  });
  return mapping;
}

export function makePreset(name: string, headers: string[], mapping: Mapping): Preset {
  const fields: ProductRow = {};
  for (const { key } of COLUMNS) {
    const index = mapping[key];
    if (index === undefined) continue;
    const header = headers[index];
    if (!header || headers.indexOf(header) !== headers.lastIndexOf(header)) {
      throw new Error('Để lưu mẫu, mỗi cột đã chọn cần có tiêu đề riêng.');
    }
    fields[key] = header;
  }
  return { name: name.trim(), fields };
}

export function reusePreset(headers: string[], preset: Preset): Mapping {
  const mapping: Mapping = {};
  for (const { key } of COLUMNS) {
    const header = preset.fields[key];
    if (!header) continue;
    const index = headers.indexOf(header);
    if (index < 0 || headers.lastIndexOf(header) !== index) {
      throw new Error('Thiếu hoặc trùng cột “' + header + '”. Hãy ghép cột thủ công.');
    }
    mapping[key] = index;
  }
  return mapping;
}

export function mappedRows(operation: Operation, mapping: Mapping, data: string[][], zip: boolean) {
  const fields = fieldsFor(operation).filter(({ key }) => mapping[key] !== undefined);
  if (mapping.code === undefined) throw new Error('Hãy chọn cột mã sản phẩm.');
  if (operation === 'create' && mapping.name === undefined) throw new Error('Hãy chọn cột tên sản phẩm.');
  if (new Set(fields.map(({ key }) => mapping[key])).size !== fields.length) {
    throw new Error('Mỗi cột Excel chỉ được ghép với một trường.');
  }
  const rows: ProductRow[] = [];
  for (const source of data) {
    const row: ProductRow = {};
    for (const { key } of fields) {
      const value = source[mapping[key]!];
      if (value) row[key] = value;
    }
    if (!Object.keys(row).length) continue;
    if (!row.code) throw new Error('Có dòng dữ liệu thiếu mã sản phẩm. Hãy kiểm tra lại Excel.');
    rows.push(row);
  }
  if (!rows.length) throw new Error('Không tìm thấy dòng sản phẩm.');
  if (!zip && !rows.some(row => Object.keys(row).length > 1)) {
    throw new Error('Hãy ghép thêm cột dữ liệu ngoài mã sản phẩm.');
  }
  return rows;
}

export function outputTable(operation: Operation, rows: ProductRow[], uploads: Record<string, string[]>) {
  const merged = rows.map(row => {
    const files = row.code && Object.hasOwn(uploads, row.code) && uploads[row.code];
    return files && files.length ? { ...row, images: files.join(', ') } : row;
  });
  const fields = fieldsFor(operation).filter(({ key }) => merged.some(row => row[key]));
  return [
    fields.map(({ header }) => header),
    ...merged.map(row => fields.map(({ key }) => row[key] ?? '')),
  ];
}
