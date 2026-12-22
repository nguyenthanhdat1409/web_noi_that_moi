'use client';

import React, { useState } from 'react';
import { useDocumentInfo } from '@payloadcms/ui';
import type { ProductImport } from '../../payload-types';
import type { CheckedFile, RowResult } from '../import/productExcel';

// Khung hướng dẫn + nút tải file mẫu: hiện ở danh sách "Lịch sử import" và đầu form tạo đợt import.
// Thêm `bar` để dùng dạng thanh gọn trên trang danh sách Sản phẩm.
const box: React.CSSProperties = {
  border: '1px solid var(--lf-line, #e5e7eb)',
  borderRadius: 'var(--lf-radius, 8px)',
  padding: '14px 18px',
  margin: '0 0 20px',
  background: 'var(--lf-surface, #fff)',
  boxShadow: 'var(--lf-shadow-xs)',
  fontSize: 13.5,
  lineHeight: 1.6,
};
const btn: React.CSSProperties = {
  display: 'inline-block',
  padding: '8px 14px',
  borderRadius: 'var(--lf-radius-sm, 4px)',
  border: '1px solid var(--lf-line-2, #d1d5db)',
  background: 'var(--lf-surface, #fff)',
  color: 'var(--lf-ink, inherit)',
  textDecoration: 'none',
  fontWeight: 500,
  marginRight: 8,
};
const primary: React.CSSProperties = { ...btn, background: 'var(--lf-wood, #111)', color: '#fff', borderColor: 'transparent' };

const TEMPLATE_URL = '/api/product-imports/template';
const CREATE_URL = '/admin/collections/product-imports/create';
const HISTORY_URL = '/admin/collections/product-imports';

const actions = {
  'would-create': 'Sẽ tạo mới', 'would-update': 'Sẽ cập nhật', failed: 'Lỗi',
  created: 'Đã tạo mới', updated: 'Đã cập nhật', skipped: 'Bỏ qua',
};

function ImportSummary({ doc }: { doc: ProductImport }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const checked = doc.status === 'checked';
  const snapshot = doc.details as CheckedFile | null;
  const results = Array.isArray(doc.details) ? doc.details as RowResult[] : snapshot?.results;
  const publish = doc.publishMode === 'published';
  const canConfirm = checked && doc.dryRun && !doc.failed && (doc.created || doc.updated) && Array.isArray(snapshot?.rows);
  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/product-imports/${doc.id}/confirm`, {
        method: 'POST', headers: { 'x-confirm-import': doc.updatedAt },
      });
      if (!res.ok) throw new Error();
      window.location.reload();
    } catch {
      setError('Chưa nhận được kết quả. Hãy tải lại trang và kiểm tra lịch sử trước khi thử lại.');
      setBusy(false);
    }
  };
  return (
    <section style={box} aria-label="Kết quả import">
      <strong>{checked ? (doc.dryRun ? 'Đã kiểm tra, chưa ghi sản phẩm' : 'Đã nhận xác nhận, hãy tải lại để xem kết quả') :
        doc.status === 'failed' ? 'Import thất bại' : doc.status === 'partial' ? 'Import thành công một phần' : 'Đã import'}</strong>
      {!!doc.rowErrors?.length && (
        <ul role="alert" style={{ maxHeight: 220, overflow: 'auto', paddingLeft: 20, color: 'var(--theme-error-600, #b42318)' }}>
          {doc.rowErrors.map(({ row, code, message }, i) => (
            <li key={i}><b>{row ? `Dòng ${row}` : 'File'} {code}</b> — {message}</li>
          ))}
        </ul>
      )}
      <p>{doc.filename} · {publish ? 'Xuất bản ngay' : 'Lưu bản nháp'}</p>
      <table style={{ width: '100%', textAlign: 'center', marginBottom: 12 }}>
        <thead><tr><th>Tạo mới</th><th>Cập nhật</th><th>Bỏ qua</th><th>Lỗi</th></tr></thead>
        <tbody><tr><td>{doc.created}</td><td>{doc.updated}</td><td>{doc.skipped}</td><td>{doc.failed}</td></tr></tbody>
      </table>
      {!!results?.length && (
        <details style={{ marginBottom: 12 }}>
          <summary style={{ cursor: 'pointer' }}>Chi tiết từng dòng</summary>
          <ol style={{ maxHeight: 240, overflow: 'auto', listStyle: 'none', padding: 0 }}>
            {results.map(({ row, code, action, message }) => (
              <li key={row}>Dòng {row} · {code} — {actions[action]} {message}</li>
            ))}
          </ol>
        </details>
      )}
      {checked && doc.dryRun && !canConfirm && <p>Hãy sửa file hoặc chế độ và tạo đợt mới để kiểm tra lại.</p>}
      {canConfirm ? (
        <>
          {publish && <p><b>Xác nhận sẽ đưa sản phẩm lên web, bao gồm nội dung bản nháp hiện có.</b></p>}
          <button type="button" disabled={busy || !!error} onClick={confirm} style={{ ...primary, cursor: busy ? 'wait' : 'pointer' }}>
            {busy ? 'Đang import…' : 'Xác nhận import'}
          </button>
        </>
      ) : null}
      <a href={CREATE_URL} style={btn}>Đợt import mới</a>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export function ProductImportHelp(props: { path?: string }) {
  const { data, collectionSlug } = useDocumentInfo();
  const inForm = Boolean(props?.path || collectionSlug === 'product-imports');
  if (inForm && data?.id && data?.status) return <ImportSummary doc={data as ProductImport} />;
  return (
    <div style={box}>
      <strong>Import sản phẩm từ Excel</strong>
      <ol style={{ margin: '6px 0 10px', paddingLeft: 18 }}>
        <li>
          Tải <b>file mẫu</b>, điền sản phẩm vào sheet <b>SanPham</b> (xem cách điền ở sheet <b>HuongDan</b>, danh mục hợp lệ ở sheet{' '}
          <b>DanhMuc</b>).
        </li>
        <li>
          Chọn file <b>.xlsx</b> và chế độ. Bấm <b>Lưu</b> để kiểm tra. Mặc định sản phẩm sẽ được lưu ở trạng thái bản nháp sau khi xác nhận.
        </li>
        <li>
          Xem số dòng tạo mới và cập nhật theo <b>Mã sản phẩm</b>. Ô trống giữ nguyên dữ liệu cũ. Khi hết lỗi, bấm <b>Xác nhận import</b> để ghi sản phẩm.
        </li>
      </ol>
      <a href={TEMPLATE_URL} style={primary}>
        ⬇ Tải file mẫu (.xlsx)
      </a>
      {!inForm && (
        <a href={CREATE_URL} style={btn}>
          + Đợt import mới
        </a>
      )}
    </div>
  );
}

export function ProductImportBar() {
  return (
    <div className="lf-import-bar" style={{ ...box, margin: '12px var(--gutter-h) 16px', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '10px 16px' }}>
      <span style={{ marginRight: 'auto' }}>Thêm / cập nhật nhiều sản phẩm cùng lúc bằng file Excel.</span>
      <a href={CREATE_URL} style={primary}>
        Import từ Excel
      </a>
      <a href={TEMPLATE_URL} style={btn}>
        File mẫu
      </a>
      <a href={HISTORY_URL} style={{ ...btn, marginRight: 0 }}>
        Lịch sử import
      </a>
    </div>
  );
}
