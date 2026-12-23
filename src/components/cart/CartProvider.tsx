'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  EMPTY_CART,
  addLine,
  applyQuote,
  cartCount,
  cartTotals,
  clearCart,
  parseCart,
  removeLine,
  setQty,
  type AddResult,
  type CartLine,
  type CartState,
} from '@/lib/cart/cart';
import { CART_DICT, type CartDict, type CartLocale } from '@/lib/cart/i18n';
import type { CartTotals, PricedLine } from '@/lib/cart/pricing';

// ---------------------------------------------------------------------------
// Store: localStorage + đồng bộ giữa các tab (sự kiện `storage`). Không cần đăng nhập.
// ---------------------------------------------------------------------------

export const CART_STORAGE_KEY = 'lf-cart-v1';

let state: CartState = EMPTY_CART;
let loaded = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    state = parseCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    state = EMPTY_CART;
  }
}

function commit(next: CartState) {
  if (next === state) return;
  state = next;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Chế độ ẩn danh / hết dung lượng: giỏ vẫn chạy trong phiên hiện tại.
  }
  emit();
}

function onStorage(e: StorageEvent) {
  if (e.key !== CART_STORAGE_KEY && e.key !== null) return;
  state = parseCart(e.key === null ? null : e.newValue);
  emit();
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener('storage', onStorage);
  };
}

const getSnapshot = () => {
  load();
  return state;
};
const getServerSnapshot = () => EMPTY_CART;
const noopSubscribe = () => () => {};

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

export type AddItem = Omit<CartLine, 'key' | 'qty' | 'error'>;

type CartCtx = {
  cart: CartState;
  count: number;
  totals: CartTotals;
  /** false trong lần render đầu (SSR / hydrate) – dùng để tránh nháy "giỏ trống". */
  hydrated: boolean;
  locale: CartLocale;
  t: CartDict;
  add: (item: AddItem, qty: number, opts?: { openDrawer?: boolean }) => AddResult;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  applyQuote: (lines: PricedLine[]) => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  /** Thông báo cho trình đọc màn hình (aria-live). */
  announce: (msg: string) => void;
};

const Ctx = createContext<CartCtx | null>(null);

export function useCart(): CartCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCart phải nằm trong <CartProvider>');
  return ctx;
}

export function CartProvider({ children, locale = 'vi' }: { children: React.ReactNode; locale?: CartLocale }) {
  const cart = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [message, setMessage] = useState('');
  const msgTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const t = CART_DICT[locale];

  const announce = useCallback((msg: string) => {
    setMessage(msg);
    clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMessage(''), 4000);
  }, []);
  useEffect(() => () => clearTimeout(msgTimer.current), []);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const add = useCallback<CartCtx['add']>(
    (item, qty, opts) => {
      const res = addLine(getSnapshot(), item, qty);
      commit(res.state);
      if (res.added > 0) {
        announce(`${t.added}: ${item.name}`);
        if (opts?.openDrawer !== false) setDrawerOpen(true);
      }
      return res;
    },
    [announce, t],
  );

  const value = useMemo<CartCtx>(
    () => ({
      cart,
      count: cartCount(cart),
      totals: cartTotals(cart),
      hydrated,
      locale,
      t,
      add,
      setQty: (key, qty) => commit(setQty(getSnapshot(), key, qty)),
      remove: (key) => commit(removeLine(getSnapshot(), key)),
      clear: () => commit(clearCart()),
      applyQuote: (lines) => commit(applyQuote(getSnapshot(), lines)),
      drawerOpen,
      openDrawer,
      closeDrawer,
      announce,
    }),
    [cart, hydrated, locale, t, add, drawerOpen, openDrawer, closeDrawer, announce],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <p className="sr-only" role="status" aria-live="polite">{message}</p>
    </Ctx.Provider>
  );
}

// ---------------------------------------------------------------------------
// Làm mới giá / tồn kho từ server (trang giỏ hàng, thanh toán)
// ---------------------------------------------------------------------------

export type QuoteState = { zones?: import('@/lib/checkout/shipping').Zone[]; loading: boolean; error: boolean; changed: boolean; totals: CartTotals | null; retry: () => void };

const signature = (lines: CartLine[]) => lines.map((l) => `${l.key}*${l.qty}`).join('|');

/** Gọi /api/cart/quote mỗi khi giỏ thay đổi (debounce), cập nhật giá/tồn kho vào giỏ. */
export function useCartQuote(): QuoteState {
  const { cart, hydrated, locale, applyQuote: apply } = useCart();
  const [st, setSt] = useState<Omit<QuoteState, 'retry'>>({ loading: true, error: false, changed: false, totals: null });
  const [nonce, setNonce] = useState(0);
  const sig = signature(cart.lines);

  useEffect(() => {
    if (!hydrated) return;
    const lines = getSnapshot().lines;
    if (!lines.length) {
      setSt({ loading: false, error: false, changed: false, totals: null });
      return;
    }
    const ctrl = new AbortController();
    setSt((s) => ({ ...s, loading: true, error: false }));
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/cart/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ locale, lines: lines.map((l) => ({ productId: l.productId, variantCode: l.variantCode, qty: l.qty })) }),
          signal: ctrl.signal,
        });
        const data = (await res.json()) as { ok: boolean; lines?: PricedLine[]; zones?: QuoteState['zones']; totals?: CartTotals };
        if (!res.ok || !data.ok || !data.lines) throw new Error('quote');
        const before = getSnapshot().lines;
        const changed = data.lines.some((p) => {
          const l = before.find((x) => x.key === p.key);
          return !l || (p.error && p.error !== l.error) || (!p.error && l.unitPrice !== p.unitPrice);
        });
        apply(data.lines);
        setSt({ loading: false, error: false, changed, zones: data.zones, totals: data.totals ?? null });
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setSt((s) => ({ ...s, loading: false, error: true }));
      }
    }, 300);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chạy lại theo chữ ký giỏ (khoá + số lượng)
  }, [sig, hydrated, locale, nonce]);

  return { ...st, retry: () => setNonce((n) => n + 1) };
}
