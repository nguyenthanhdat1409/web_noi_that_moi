'use client';
import { useEffect, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { CardProduct } from '@/lib/product';

type State = { status: 'idle' | 'loading' | 'error'; items: CardProduct[]; loadedFor: string };

/**
 * Thẻ sản phẩm hiện tại cho danh sách id (lấy lại từ CMS mỗi lần → giá/tình trạng luôn mới).
 * Sản phẩm đã xoá / ẩn / ngừng bán không có trong kết quả → `onMissing` để dọn khỏi localStorage.
 */
export function useCards(ids: string[], onMissing?: (alive: string[]) => void) {
  const locale = useLocale();
  const key = ids.join(',');
  const [state, setState] = useState<State>({ status: 'idle', items: [], loadedFor: '' });

  useEffect(() => {
    if (!key) {
      setState({ status: 'idle', items: [], loadedFor: '' });
      return;
    }
    const ctrl = new AbortController();
    setState((s) => ({ ...s, status: 'loading' }));
    fetch(`/api/catalog?ids=${key}&locale=${locale}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((json: { items: CardProduct[] }) => {
        setState({ status: 'idle', items: json.items, loadedFor: key });
        if (onMissing && json.items.length < key.split(',').length) onMissing(json.items.map((p) => p.id));
      })
      .catch((err: unknown) => {
        if ((err as Error)?.name !== 'AbortError') setState((s) => ({ ...s, status: 'error' }));
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, locale]);

  // Giữ thứ tự + phản hồi ngay khi bỏ một món (không cần tải lại).
  const items = state.items.filter((p) => ids.includes(p.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return { items, status: state.status, ready: state.loadedFor !== '' || !key };
}
