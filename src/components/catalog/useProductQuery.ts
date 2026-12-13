'use client';
// Trạng thái bộ lọc = URL query (chia sẻ link được, Back/Forward đúng) + tải dữ liệu từ /api/catalog.
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { isDefaultQuery, parseFilters, serializeFilters, type Filters } from '@/lib/catalog/filters';
import type { CardProduct } from '@/lib/product';

export type ProductPage = { items: CardProduct[]; total: number; page: number; hasMore: boolean };
type Status = 'idle' | 'loading' | 'loading-more' | 'error';

/** Kết quả trang 1 tính sẵn ở server, theo query string (vd. "sort=newest"); "" = mặc định. */
export type ProductPresets = Record<string, ProductPage>;

/** qs: query string hiện tại của URL (ProductBrowser lấy qua SearchParamsSync; "" khi render ở server / lúc hydrate). */
export function useProductQuery({ scope, initial, presets, qs }: { scope?: string; initial: ProductPage | null; presets?: ProductPresets; qs: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(new URLSearchParams(qs)), [qs]);
  // Trang 1 đã có sẵn từ server (mặc định hoặc lối tắt Hàng mới / Bán chạy / Giảm giá) → hiện ngay, không chờ tải.
  const seedOf = (f: Filters): ProductPage | null =>
    f.page !== 1 ? null : isDefaultQuery(f) ? initial : (presets?.[serializeFilters(f)] ?? null);

  const [data, setData] = useState<ProductPage | null>(() => seedOf(filters));
  const [status, setStatus] = useState<Status>(() => (seedOf(filters) ? 'idle' : 'loading'));
  const [nonce, setNonce] = useState(0);
  const skipFetchFor = useRef<string | null>(seedOf(filters) ? serializeFilters(filters) : null);

  const apiUrl = useCallback(
    (f: Filters, mode: 'upto' | 'only') => {
      const p = new URLSearchParams(serializeFilters(f));
      p.set('locale', locale);
      if (scope) p.set('scope', scope);
      if (mode === 'only') p.set('mode', 'only');
      return `/api/catalog?${p}`;
    },
    [locale, scope],
  );

  // Tải lại khi bộ lọc trên URL đổi (bấm lọc, Back/Forward, mở link chia sẻ).
  const key = serializeFilters(filters);
  useEffect(() => {
    if (skipFetchFor.current === key) {
      skipFetchFor.current = null;
      return;
    }
    const seed = nonce === 0 ? seedOf(filters) : null;
    if (seed) {
      setData(seed);
      setStatus('idle');
      return;
    }
    const ctrl = new AbortController();
    setStatus('loading');
    fetch(apiUrl(filters, 'upto'), { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((json: ProductPage) => {
        setData(json);
        setStatus('idle');
      })
      .catch((err: unknown) => {
        if ((err as Error)?.name !== 'AbortError') setStatus('error');
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, nonce, apiUrl]);

  /** Đổi bộ lọc: thêm một mục lịch sử (Back quay lại bộ lọc trước), về trang 1. */
  const update = useCallback(
    (patch: Partial<Filters>, opts: { replace?: boolean } = {}) => {
      const next = serializeFilters({ ...filters, page: 1, ...patch });
      const url = `${pathname}${next ? `?${next}` : ''}`;
      if (opts.replace) window.history.replaceState(null, '', url);
      else window.history.pushState(null, '', url);
    },
    [filters, pathname],
  );

  /** "Xem thêm": tải trang kế tiếp, nối vào danh sách, ghi số trang lên URL (không tạo mục lịch sử mới). */
  const loadMore = useCallback(async () => {
    if (!data?.hasMore || status !== 'idle') return;
    const next = { ...filters, page: filters.page + 1 };
    setStatus('loading-more');
    try {
      const r = await fetch(apiUrl(next, 'only'));
      if (!r.ok) throw new Error(String(r.status));
      const json: ProductPage = await r.json();
      const seen = new Set(data.items.map((p) => p.id));
      setData({ ...json, items: [...data.items, ...json.items.filter((p) => !seen.has(p.id))] });
      setStatus('idle');
      skipFetchFor.current = serializeFilters(next);
      const q = serializeFilters(next);
      window.history.replaceState(null, '', `${pathname}${q ? `?${q}` : ''}`);
    } catch {
      setStatus('error');
    }
  }, [apiUrl, data, filters, pathname, status]);

  const retry = useCallback(() => setNonce((n) => n + 1), []);

  return { filters, data, status, update, loadMore, retry };
}
