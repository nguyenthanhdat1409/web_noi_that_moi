'use client';

import React, { useEffect, useState } from 'react';
import { useDocumentInfo } from '@payloadcms/ui';
import type { CellValue } from 'exceljs';
import { autoMap, fieldsFor, importOptions, makePreset, mappedRows, outputTable, reusePreset,
  type Mapping, type Operation, type Preset, type ProductRow } from './importMapping';
import type { planZip } from './importZip';

type Sheet = { headers: string[]; rows: string[][] };
type Review = {
  rows: ProductRow[];
  plan?: Awaited<ReturnType<typeof planZip>>;
  uploaded?: Record<string, string[]>;
};
const modes = {
  create: 'Tạo mới', update: 'Cập nhật', price: 'Chỉ cập nhật giá',
  images: 'Chỉ cập nhật ảnh', upsert: 'Tạo mới hoặc cập nhật',
};
const labels: Partial<Record<keyof ProductRow, string>> = {
  priceType: 'Kiểu giá', priceFrom: 'Giá từ (VNĐ)', priceTo: 'Giá đến (VNĐ)', rooms: 'Phòng',
};
const storageKey = 'product-imports:mapping:v1';
const grid: React.CSSProperties = {
  display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
};
const control: React.CSSProperties = {
  display: 'block', width: '100%', marginTop: 4, padding: 8, borderRadius: 5,
  color: 'inherit', background: 'var(--theme-input-bg)', border: '1px solid var(--theme-elevation-250)',
};
const actions: React.CSSProperties = { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' };

function cellText(value: CellValue): string {
  if (value == null) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value !== 'object') return String(value).trim();
  if ('richText' in value) return value.richText.map(part => part.text).join('').trim();
  if ('text' in value) return value.text.trim();
  if ('error' in value || value.result == null) throw new Error('Có ô lỗi hoặc công thức chưa tính. Hãy lưu lại Excel dưới dạng giá trị.');
  return cellText(value.result);
}

async function readSheet(file: File): Promise<Sheet> {
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Hãy chọn tệp .xlsx.');
  const Excel = (await import('exceljs')).default;
  const book = new Excel.Workbook();
  try {
    await book.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error('Không đọc được tệp. Hãy kiểm tra định dạng Excel và bỏ mật khẩu nếu có.');
  }
  const sheet = book.getWorksheet('SanPham') ?? book.worksheets[0];
  if (!sheet) throw new Error('Tệp không có trang tính.');
  const rows: string[][] = [];
  let header: number | undefined;
  sheet.eachRow((row, number) => {
    const values: string[] = [];
    row.eachCell((cell, column) => { values[column - 1] = cellText(cell.value); });
    if (!values.some(Boolean)) return;
    if (header === undefined && number <= 5 && autoMap(values).code !== undefined) header = rows.length;
    rows.push(values);
    if (rows.length > 2005) throw new Error('Mỗi đợt chỉ hỗ trợ tối đa 2.000 sản phẩm.');
  });
  header ??= 0;
  const headers = rows[header];
  if (!headers || rows.length <= header + 1) throw new Error('Cần một dòng tiêu đề và ít nhất một dòng sản phẩm.');
  return { headers, rows: rows.slice(header + 1) };
}

// Match against real codes so a suffix like _1 cannot silently target the wrong product.
async function catalogCodes(): Promise<string[]> {
  const codes = new Set<string>();
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({
      'select[code]': 'true', depth: '0', limit: '500', sort: 'id', draft: 'true', page: String(page),
    });
    const response = await fetch('/api/products?' + params, { cache: 'no-store' });
    const result = response.ok ? await response.json() : null;
    if (!Array.isArray(result?.docs) || typeof result.hasNextPage !== 'boolean') {
      throw new Error('Không lấy được mã sản phẩm. Hãy thử lại hoặc chọn thêm Excel có cột mã.');
    }
    for (const doc of result.docs) {
      if (typeof doc.code === 'string' && doc.code.trim()) codes.add(doc.code.trim());
    }
    if (!result.hasNextPage) return [...codes];
  }
}

async function submit(review: Review, options: ReturnType<typeof importOptions>) {
  const Excel = (await import('exceljs')).default;
  const book = new Excel.Workbook();
  book.addWorksheet('SanPham').addRows(outputTable(options.operation, review.rows, review.uploaded ?? {}));
  const body = new FormData();
  body.append('file', new Blob([await book.xlsx.writeBuffer()], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }), 'san-pham-' + Date.now() + '.xlsx');
  body.append('_payload', JSON.stringify(options));
  const response = await fetch('/api/product-imports', { method: 'POST', body });
  const result = await response.json().catch(() => null);
  const id = result?.doc?.id;
  if (!response.ok || id == null) throw new Error(result?.errors?.[0]?.message || result?.message || 'Không tạo được đợt nhập. Hãy kiểm tra lịch sử trước khi thử lại.');
  window.location.assign('/admin/collections/product-imports/' + encodeURIComponent(id));
}

export function ImportTools() {
  const { id, data } = useDocumentInfo();
  return id != null || data?.id != null ? null : <Wizard />;
}

function Wizard() {
  const [operation, setOperation] = useState<Operation>('create');
  const [publish, setPublish] = useState<'draft' | 'published'>('draft');
  const [sheet, setSheet] = useState<Sheet>();
  const [zip, setZip] = useState<File>();
  const [mapping, setMapping] = useState<Mapping>({});
  const [presets, setPresets] = useState<Preset[]>([]);
  const [name, setName] = useState('');
  const [review, setReview] = useState<Review>();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      if (Array.isArray(stored)) setPresets(stored.filter(p => typeof p?.name === 'string' && p.fields && typeof p.fields === 'object'));
    } catch {
      setNotice('Không đọc được mẫu ghép cột trên trình duyệt này.');
    }
  }, []);

  async function run(message: string, task: () => Promise<void>) {
    setBusy(message);
    setError('');
    setNotice('');
    try { await task(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Đã xảy ra lỗi. Hãy thử lại.'); }
    finally { setBusy(''); }
  }

  function savePreset() {
    if (!sheet || !name.trim()) return;
    const preset = makePreset(name, sheet.headers, mapping);
    const next = [...presets.filter(p => p.name !== preset.name), preset];
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { throw new Error('Không thể lưu mẫu trên trình duyệt này.'); }
    setPresets(next);
    setNotice('Đã lưu mẫu “' + preset.name + '” trên trình duyệt này.');
  }

  async function prepare() {
    let rows = sheet ? mappedRows(operation, mapping, sheet.rows, !!zip) : [];
    if (!sheet && (operation !== 'images' || !zip)) throw new Error('Hãy chọn tệp Excel.');
    const codes = sheet ? rows.map(row => row.code!) : await catalogCodes();
    if (zip && new Set(codes).size !== codes.length) throw new Error('Hãy bỏ mã trùng trước khi ghép ảnh.');
    if (rows.length > 2000) throw new Error('Mỗi đợt chỉ hỗ trợ tối đa 2.000 sản phẩm.');
    const plan = zip ? await (await import('./importZip')).planZip(zip, codes) : undefined;
    if (plan) {
      if (!plan.count || !plan.codes.length) throw new Error('Không tìm thấy ảnh phù hợp trong ZIP.');
      if (!sheet) rows = plan.codes.map(code => ({ code }));
      else if (imagesOnly) {
        const matched = new Set(plan.codes);
        rows = rows.filter(row => row.images || matched.has(row.code!));
        if (!rows.length) throw new Error('Không có mã sản phẩm nào khớp với ảnh.');
      }
      if (rows.length > 2000) throw new Error('Hãy chia ZIP thành các đợt tối đa 2.000 sản phẩm.');
    }
    setReview({ rows, plan });
  }

  async function send() {
    if (!review) return;
    let ready = review;
    if (review.plan && !review.uploaded) {
      const uploaded = await review.plan.upload((done, total) => setBusy('Đang tải ảnh ' + done + '/' + total));
      ready = { ...review, uploaded };
      setReview(ready);
    }
    setBusy('Đang gửi Excel để kiểm tra…');
    await submit(ready, importOptions(operation, publish));
  }

  const imagesOnly = operation === 'images';
  return (
    <section aria-label="Nhập sản phẩm" style={{ padding: 18, border: '1px solid var(--theme-elevation-200)', borderRadius: 8, marginBottom: 20 }}>
      <fieldset disabled={!!busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: 'grid', gap: 16 }}>
        <div hidden={!!review}>
          <h3>1. Chọn cách nhập</h3>
          <div style={{ ...grid, margin: '12px 0' }}>
            <label>Thao tác
              <select style={control} value={operation} onChange={e => {
                const next = e.target.value as Operation;
                setOperation(next);
                if (next === 'price') setZip(undefined);
                setError('');
              }}>
                {Object.entries(modes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <label>Trạng thái sau khi xác nhận
              <select style={control} value={publish} onChange={e => setPublish(e.target.value === 'published' ? 'published' : 'draft')}>
                <option value="draft">Bản nháp</option><option value="published">Xuất bản</option>
              </select>
            </label>
          </div>
          {(imagesOnly || operation === 'price') && <p>Chỉ áp dụng cho mã đã có. Các cột ngoài mã và {imagesOnly ? 'ảnh' : 'giá'} sẽ bị bỏ qua.</p>}
          <div style={grid}>
            <label>Excel (.xlsx){imagesOnly && ' · Có thể bỏ qua nếu có ZIP'}
              <input style={control} type="file" accept=".xlsx" onChange={e => {
                const input = e.currentTarget;
                const file = input.files?.[0];
                setSheet(undefined);
                setMapping({});
                if (file) void run('Đang đọc Excel…', async () => {
                  try {
                    const parsed = await readSheet(file);
                    setSheet(parsed);
                    setMapping(autoMap(parsed.headers));
                  } catch (e) { input.value = ''; throw e; }
                });
              }} />
            </label>
            {operation !== 'price' && <label>Ảnh theo mã sản phẩm (.zip) · Tùy chọn
              <input type="file" style={control} accept=".zip" onChange={e => setZip(e.target.files?.[0])} />
            </label>}
          </div>
          {operation !== 'price' && <p>Trong ZIP, đặt tên ảnh đại diện theo mã (SP001.jpg), ảnh bổ sung theo thứ tự (SP001_1.jpg, SP001_2.jpg).
            {imagesOnly && ' Nếu không có Excel, hệ thống sẽ đối chiếu với mã trong danh mục sản phẩm.'}</p>}
          <div style={{ ...actions, marginTop: 10 }}>
            <a href="/api/product-imports/template">Tải Excel mẫu</a>
            {(sheet || zip) && <button type="button" className="lf-btn lf-btn--light" onClick={e => {
              e.currentTarget.closest('fieldset')?.querySelectorAll<HTMLInputElement>('input[type=file]').forEach(input => { input.value = ''; });
              setSheet(undefined); setZip(undefined); setMapping({}); setError('');
            }}>Bỏ tệp đã chọn</button>}
          </div>
          {sheet && <>
            <h3 style={{ margin: '20px 0 10px' }}>2. Ghép cột · {sheet.rows.length} dòng</h3>
            <div style={{ ...actions, marginBottom: 12 }}>
              <select aria-label="Dùng mẫu đã lưu" style={{ ...control, width: 'auto', maxWidth: '100%' }} value="" onChange={e => {
                const preset = presets[Number(e.target.value)];
                if (preset) void run('', async () => { setMapping(reusePreset(sheet.headers, preset)); setName(preset.name); });
              }}>
                <option value="" disabled>Dùng mẫu đã lưu</option>
                {presets.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}
              </select>
              <input aria-label="Tên mẫu ghép cột" placeholder="Tên mẫu ghép cột" maxLength={80} style={{ ...control, width: 'auto', maxWidth: '100%' }}
                value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }} />
              <button type="button" className="lf-btn lf-btn--light" disabled={!name.trim()} onClick={() => void run('', async () => savePreset())}>
                {presets.some(p => p.name === name.trim()) ? 'Ghi đè mẫu' : 'Lưu mẫu'}
              </button>
            </div>
            <div style={grid}>
              {fieldsFor(operation).map(({ key, header }) => (
                <label key={key}>{labels[key] ?? header}{(key === 'code' || (key === 'name' && operation === 'create')) && ' *'}
                  <select style={control} value={mapping[key] ?? ''} onChange={e => {
                    setMapping({ ...mapping, [key]: e.target.value === '' ? undefined : Number(e.target.value) });
                    setError('');
                  }}>
                    <option value="">Bỏ qua</option>
                    {sheet.headers.map((title, index) => title && <option key={index} value={index}>{index + 1}. {title}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </>}
          <button style={{ marginTop: 16 }} className="lf-btn lf-btn--primary" type="button" disabled={!sheet && !(imagesOnly && zip)}
            onClick={() => void run('Đang đối chiếu dữ liệu…', prepare)}>Xem lại trước khi gửi</button>
        </div>
        {review && <>
          <h3>{sheet ? 3 : 2}. Xem lại · {modes[operation]}</h3>
          <div>{review.rows.length} dòng · {publish === 'draft' ? 'Bản nháp' : 'Xuất bản'} sau khi xác nhận nhập</div>
          <div style={{ overflowWrap: 'anywhere' }}>Mã sản phẩm: {review.rows.slice(0, 5).map(row => row.code).join(', ')}{review.rows.length > 5 && '…'}</div>
          {sheet && <div>Trường đã ghép: {fieldsFor(operation)
            .filter(({ key }) => mapping[key] !== undefined)
            .map(({ key, header }) => labels[key] ?? header).join(', ')}</div>}
          {review.plan && <strong>{review.uploaded ? 'Đã tải ảnh vào thư viện.' :
            'Bạn sắp tải ' + review.plan.count + ' ảnh của ' + review.plan.codes.length + ' mã vào thư viện. Ảnh vẫn được lưu kể cả khi không nhập sản phẩm.'}
            {' '}Ảnh ZIP thay thế danh sách ảnh trong Excel cho mã tương ứng.</strong>}
          <div>Sản phẩm chỉ thay đổi khi bạn xác nhận ở trang kết quả kiểm tra.</div>
          <div style={actions}>
            <button type="button" className="lf-btn lf-btn--light" onClick={() => { setReview(undefined); setError(''); }}>Quay lại</button>
            <button type="button" className="lf-btn lf-btn--primary" onClick={() => void run('Đang chuẩn bị…', send)}>
              {review.plan && !review.uploaded ? 'Xác nhận tải ảnh vào thư viện và kiểm tra' : 'Gửi để kiểm tra'}
            </button>
          </div>
        </>}
      </fieldset>
      <div role="status">{busy || notice}</div>
      {error && <p role="alert" style={{ color: 'var(--theme-error-600)' }}>{error}</p>}
      <small>Bạn cũng có thể tải Excel mẫu đã điền bằng trình tải tệp mặc định của Payload và bấm Lưu.</small>
    </section>
  );
}
