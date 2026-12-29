'use client';

import React, { useEffect, useState } from 'react';
import { useDocumentInfo } from '@payloadcms/ui';
import type { ProductImport } from '../../payload-types';
import type { RowResult } from '../import/productExcel';
import { ImportTools } from './ImportTools';
import styles from './ProductImportHelp.module.css';

const api = '/api/product-imports';
const historyURL = '/admin/collections/product-imports';
const createURL = historyURL + '/create';
const samples = {
  full: 'Đầy đủ',
  price: 'Giá bán',
  images: 'Hình ảnh',
  create: 'Tạo mới',
  update: 'Cập nhật',
};
const actions = {
  'would-create': 'Sẽ tạo mới',
  'would-update': 'Sẽ cập nhật',
  failed: 'Lỗi',
  created: 'Đã tạo mới',
  updated: 'Đã cập nhật',
  skipped: 'Bỏ qua',
};
type Result = RowResult & { changes?: { field: string; before: string; after: string }[] };
type Details = {
  rows?: unknown[];
  results?: Result[];
  progress?: { done: number; total: number; running: boolean };
  rollback?: { restored: number; conflicts: string[] };
};
type Category = { slug: string; title: string };

function Downloads() {
  const [sample, setSample] = useState('full');
  const [kind, setKind] = useState('full');
  const [category, setCategory] = useState('');
  const [q, setQuery] = useState('');
  const [page, setPage] = useState('1');
  const [categories, setCategories] = useState<Category[] | null>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(api + '/export-options', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.categories)) throw new Error();
        if (!controller.signal.aborted) setCategories(data.categories);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCategories(null);
      });
    return () => controller.abort();
  }, [attempt]);
  const query = new URLSearchParams({ kind, category, q: q.trim(), page });
  const validPage = /^[1-9]\d*$/.test(page) && Number.isSafeInteger(Number(page));
  // These controls also live inside Payload's upload form.
  return (
    <div
      className={styles.downloads}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
    >
      <div className={styles.line}>
        <label>
          File mẫu
          <select value={sample} onChange={(e) => setSample(e.target.value)}>
            {Object.entries(samples).map(([value, title]) => (
              <option key={value} value={value}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <a className={styles.button} download href={api + '/sample?kind=' + sample}>
          Tải mẫu .xlsx
        </a>
      </div>
      <div className={styles.line}>
        <label>
          Dữ liệu xuất
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="full">Đầy đủ</option>
            <option value="price">Giá bán</option>
            <option value="images">Hình ảnh</option>
          </select>
        </label>
        <label>
          Danh mục
          <select
            disabled={!categories}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage('1');
            }}
          >
            <option value="">Tất cả</option>
            {categories?.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tìm sản phẩm
          <input
            type="search"
            placeholder="Tên hoặc mã"
            value={q}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage('1');
            }}
          />
        </label>
        <label>
          Trang
          <input
            inputMode="numeric"
            value={page}
            aria-invalid={!validPage}
            onChange={(e) => setPage(e.target.value)}
          />
        </label>
        <a
          className={styles.primary}
          download
          aria-disabled={!validPage}
          href={validPage ? api + '/export?' + query : undefined}
        >
          Xuất Excel
        </a>
      </div>
      {!validPage && <span role="alert">Nhập số trang nguyên từ 1.</span>}
      {categories === null && (
        <span role="alert">
          Không tải được danh mục.{' '}
          <button
            type="button"
            className={styles.button}
            onClick={() => {
              setCategories(undefined);
              retry(attempt + 1);
            }}
          >
            Thử lại
          </button>
        </span>
      )}
    </div>
  );
}

function detailsOf(doc: ProductImport): Details {
  return Array.isArray(doc.details)
    ? { results: doc.details as Result[] }
    : ((doc.details as Details | null) ?? {});
}
function running(doc: ProductImport) {
  return detailsOf(doc).progress?.running ?? (doc.status === 'checked' && doc.dryRun === false);
}

function ImportSummary({ initial }: { initial: ProductImport }) {
  const [doc, setDoc] = useState(initial);
  const [excluded, setExcluded] = useState(new Set<number>());
  const [busy, setBusy] = useState<'confirm' | 'rollback' | null>(null);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('all');
  const url = api + '/' + doc.id;
  const { results = [], rows, progress, rollback } = detailsOf(doc);
  const processing = running(doc);
  const preview = doc.status === 'checked' && doc.dryRun;
  const publish = doc.publishMode === 'published';
  const valid = new Set(
    preview && Array.isArray(rows)
      ? results.filter((r) => r.action === 'would-create' || r.action === 'would-update').map((r) => r.row)
      : [],
  );
  const selected = [...valid].filter((row) => !excluded.has(row));
  const locked = !!busy || processing || !!error;
  const canRollback =
    !doc.dryRun &&
    !rollback &&
    (doc.status === 'success' || doc.status === 'partial') &&
    !!(doc.created || doc.updated);
  const visible = results.filter(
    (r) => filter === 'all' || (filter === 'valid' ? valid.has(r.row) : r.action === filter),
  );
  const start = page * 25;
  const refreshError = 'Chưa xác định được kết quả. Hãy tải lại trang và kiểm tra lịch sử trước khi thử lại.';

  // Poll even while a synchronous confirmation request is pending.
  useEffect(() => {
    if (error || (!processing && !busy)) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let lastAdvance = Date.now();
    let lastDone = -1;
    async function poll() {
      try {
        const response = await fetch(url + '?depth=0', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error();
        const next: ProductImport = await response.json();
        if (next.id !== initial.id || !next.status) throw new Error();
        if (controller.signal.aborted) return;
        const done = detailsOf(next).progress?.done;
        if (running(next) && done != null && !busy) {
          if (done !== lastDone) {
            lastDone = done;
            lastAdvance = Date.now();
          } else if (Date.now() - lastAdvance > 20000) {
            lastAdvance = Date.now();
            await fetch(url + '/resume', { method: 'POST', signal: controller.signal,
              headers: { 'x-confirm-import': next.updatedAt } });
          }
        }
        if (!busy || running(next)) {
          setDoc(next);
          if (!running(next)) {
            setPage(0);
            setFilter('all');
            return;
          }
        }
        timer = setTimeout(poll, 1500);
      } catch {
        if (!controller.signal.aborted && !busy) setError(refreshError);
      }
    }
    timer = setTimeout(poll, 1500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [busy, processing, error, url, initial.id]);

  async function submit(action: 'confirm' | 'rollback') {
    const confirm = action === 'confirm';
    const question = confirm
      ? 'Nhập ' +
        selected.length +
        ' dòng đã chọn? ' +
        (publish
          ? 'Sản phẩm và nội dung nháp hiện có sẽ được xuất bản ngay.'
          : 'Sản phẩm sẽ được lưu dưới dạng bản nháp.')
      : 'Hoàn tác đợt nhập ' + doc.filename + '? Hãy kiểm tra các sản phẩm có xung đột sau khi hoàn tác.';
    if (locked || !window.confirm(question)) return;
    setBusy(action);
    try {
      const response = await fetch(url + '/' + action, {
        method: 'POST',
        headers: {
          'x-confirm-import': doc.updatedAt,
          ...(confirm ? { 'Content-Type': 'application/json' } : {}),
        },
        body: confirm ? JSON.stringify({ rows: selected }) : undefined,
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError((typeof body?.message === 'string' && body.message) || refreshError);
        return;
      }
      const fresh = await fetch(url + '?depth=0', { cache: 'no-store' });
      if (!fresh.ok) throw new Error();
      const next: ProductImport = await fresh.json();
      if (
        next.id !== doc.id ||
        !next.status ||
        (!running(next) && (confirm ? next.dryRun : !detailsOf(next).rollback))
      )
        throw new Error();
      setDoc(next);
      setFilter('all');
      setPage(0);
    } catch {
      setError(refreshError);
    } finally {
      setBusy(null);
    }
  }

  const heading =
    busy === 'rollback'
      ? 'Đang hoàn tác…'
      : processing || busy
        ? 'Đang nhập sản phẩm…'
        : rollback
          ? 'Kết quả hoàn tác'
          : preview
            ? 'Xem trước · Chưa ghi dữ liệu'
            : doc.status === 'failed'
              ? 'Nhập thất bại'
              : doc.status === 'partial'
                ? 'Đã nhập một phần'
                : 'Đã nhập sản phẩm';
  return (
    <section className={styles.panel} aria-label="Kết quả nhập sản phẩm">
      <div className={styles.line}>
        <strong className={styles.title} role="status">
          {heading}
        </strong>
        <a className={styles.button} href={historyURL}>
          Lịch sử nhập
        </a>
        <a className={styles.button} href={createURL}>
          Đợt nhập mới
        </a>
      </div>
      <p>
        {doc.filename} · {publish ? 'Xuất bản ngay' : 'Lưu bản nháp'}
      </p>
      {(processing || busy) && (
        <div role="status">
          <progress
            aria-label="Tiến độ nhập"
            max={progress?.total || 1}
            value={progress?.running ? progress.done : undefined}
          />{' '}
          {progress?.running && `${progress.done} / ${progress.total} dòng`}
        </div>
      )}
      {rollback && (
        <div>
          <b>Đã khôi phục {rollback.restored} sản phẩm.</b>
          {!!rollback.conflicts.length && (
            <details open>
              <summary>Cần kiểm tra {rollback.conflicts.length} xung đột</summary>
              <ul>
                {rollback.conflicts.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      <div className={styles.counts}>
        <span>
          Tạo mới <b>{doc.created ?? 0}</b>
        </span>
        <span>
          Cập nhật <b>{doc.updated ?? 0}</b>
        </span>
        <span>
          Bỏ qua <b>{doc.skipped ?? 0}</b>
        </span>
        <span>
          Lỗi <b>{doc.failed ?? 0}</b>
        </span>
      </div>
      {(!!doc.failed || !!doc.rowErrors?.length) && (
        <div className={styles.warning}>
          <a download href={url + '/errors'}>
            Tải báo cáo lỗi
          </a>
          {!!doc.rowErrors?.length && (
            <ul>
              {doc.rowErrors.map(({ row, code, message }, i) => (
                <li key={i}>
                  {row ? 'Dòng ' + row : 'File'} {code} — {message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {!!results.length && (
        <>
          <div className={styles.line}>
            <label>
              Hiển thị
              <select
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(0);
                }}
              >
                <option value="all">Tất cả ({results.length})</option>
                {!!valid.size && <option value="valid">Có thể nhập ({valid.size})</option>}
                <option value="failed">Lỗi</option>
                <option value="skipped">Bỏ qua</option>
              </select>
            </label>
            {!!valid.size && (
              <button
                type="button"
                className={styles.button}
                disabled={locked}
                onClick={() => setExcluded(selected.length === valid.size ? valid : new Set())}
              >
                {selected.length === valid.size ? 'Bỏ chọn tất cả' : 'Chọn tất cả dòng hợp lệ'}
              </button>
            )}
          </div>
          <ul className={styles.results}>
            {visible.slice(start, start + 25).map(({ row, code, action, message, changes }) => (
              <li key={row}>
                <div className={styles.line}>
                  <label className={styles.row}>
                    {valid.has(row) && (
                      <input
                        type="checkbox"
                        disabled={locked}
                        checked={!excluded.has(row)}
                        onChange={(e) => {
                          const next = new Set(excluded);
                          if (e.target.checked) next.delete(row);
                          else next.add(row);
                          setExcluded(next);
                        }}
                      />
                    )}
                    Dòng {row} · {code}
                  </label>
                  <b>{actions[action]}</b>
                </div>
                {message && <div>{message}</div>}
                {changes?.map(({ field, before, after }, i) => (
                  <div key={i} className={styles.change}>
                    <b>{field}</b>
                    <span>
                      Trước <del>{before || '(trống)'}</del>
                    </span>
                    <span>
                      Sau <ins>{after || '(trống)'}</ins>
                    </span>
                  </div>
                ))}
              </li>
            ))}
          </ul>
          {!visible.length && <p>Không có dòng phù hợp.</p>}
          {visible.length > 25 && (
            <div className={styles.line}>
              <button
                type="button"
                className={styles.button}
                disabled={!page}
                onClick={() => setPage(page - 1)}
              >
                Trang trước
              </button>
              {page + 1} / {Math.ceil(visible.length / 25)}
              <button
                type="button"
                className={styles.button}
                disabled={start + 25 >= visible.length}
                onClick={() => setPage(page + 1)}
              >
                Trang sau
              </button>
            </div>
          )}
        </>
      )}
      {preview && !valid.size && <p>Không có dòng có thể nhập. Kiểm tra lại file và chế độ nếu cần.</p>}
      {!!valid.size && (
        <>
          <p>
            Đã chọn {selected.length} / {valid.size} dòng hợp lệ trên tất cả các trang. Chỉ những dòng đã chọn
            sẽ được ghi.
          </p>
          {publish && (
            <p className={styles.warning}>Xác nhận sẽ xuất bản ngay cả nội dung bản nháp hiện có.</p>
          )}
          <button
            type="button"
            className={styles.primary}
            disabled={locked || !selected.length}
            onClick={() => submit('confirm')}
          >
            Xác nhận nhập {selected.length} dòng
          </button>
        </>
      )}
      {canRollback && (
        <button type="button" className={styles.button} disabled={locked} onClick={() => submit('rollback')}>
          Hoàn tác đợt nhập
        </button>
      )}
      {error && (
        <p role="alert">
          {error}{' '}
          <button type="button" className={styles.button} onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
        </p>
      )}
    </section>
  );
}

export function ProductImportHelp({ path }: { path?: string }) {
  const { data, collectionSlug } = useDocumentInfo();
  const inForm = !!path || collectionSlug === 'product-imports';
  if (inForm && data?.id && data.status)
    return <ImportSummary key={data.id + '-' + data.updatedAt} initial={data as ProductImport} />;
  const creating = inForm && !data?.id;
  return (
    <>
      <section className={styles.panel}>
        <div className={styles.line}>
          <strong className={styles.title}>Nhập sản phẩm từ Excel</strong>
          <a className={styles.button} href={creating ? historyURL : createURL}>
            {creating ? 'Lịch sử nhập' : 'Đợt nhập mới'}
          </a>
        </div>
        <Downloads />
        <p>
          Điền trang <b>SanPham</b> theo mã sản phẩm. Xem <b>HuongDan</b> và <b>DanhMuc</b> trong file mẫu.
          Khi cập nhật, ô trống giữ nguyên dữ liệu cũ.
        </p>
        {creating && (
          <p>
            Dùng công cụ bên dưới để ghép cột, chọn chế độ nhập và gửi Excel
            kèm ảnh ZIP. Tải file .xlsx lên biểu mẫu và bấm <b>Lưu</b> để kiểm tra trước khi chọn dòng và xác
            nhận.
          </p>
        )}
      </section>
      {creating && <ImportTools />}
    </>
  );
}

export function ProductImportBar() {
  return (
    <div className={`lf-import-bar ${styles.panel} ${styles.bar} ${styles.line}`}>
      <strong className={styles.title}>Sản phẩm · Excel</strong>
      <a className={styles.primary} href={createURL}>
        Nhập từ Excel
      </a>
      <a className={styles.button} download href={api + '/sample?kind=full'}>
        File mẫu
      </a>
      <a className={styles.button} download href={api + '/export?kind=full&page=1'}>
        Xuất trang 1
      </a>
      <a className={styles.button} href={historyURL}>
        Lịch sử nhập
      </a>
    </div>
  );
}
