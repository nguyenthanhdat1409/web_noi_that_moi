"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@payloadcms/ui";
import { Icon } from "./icons";
import {
  flashTitle,
  pickNewOrders,
  type OrderAlert,
  type OrderLite,
} from "./newOrders";

// Báo đơn hàng mới khi đang mở Admin:
// - Hỏi /api/orders mỗi 20 giây (và ngay khi quay lại tab) xem có đơn id lớn hơn mốc đã thấy không.
//   Đọc qua REST nên theo đúng quyền: Sale chỉ được báo đơn mình xem được.
// - Có đơn mới → tiếng "ting", popup của hệ điều hành (nếu đã cho phép), hộp thông báo góc màn hình,
//   tiêu đề tab "(1) Đơn hàng mới · …".
// - Mở nhiều tab: mốc lưu chung trong localStorage → tab nào thấy trước thì báo, tab khác bỏ qua.

const POLL_MS = 20_000;
const LAST_KEY = "lf-order-watch-last-v1";
const PREF_KEY = "lf-order-alerts-v1";
const TOAST_MS = 20_000;

export type AlertPrefs = { sound: boolean; desktop: boolean };
const DEFAULT_PREFS: AlertPrefs = { sound: true, desktop: true };

const read = <T,>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : (JSON.parse(v) as T);
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* chế độ riêng tư / bị chặn: bỏ qua */
  }
};

// ---------- Âm thanh: tự tổng hợp bằng Web Audio (không cần file mp3) ----------

let audioCtx: AudioContext | null = null;

/** Trình duyệt chỉ cho phát âm thanh sau một lần người dùng bấm / gõ: tạo AudioContext ở lần đó. */
function unlockAudio() {
  if (typeof window === "undefined") return;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return;
  audioCtx ??= new Ctx();
  if (audioCtx.state === "suspended") void audioCtx.resume();
}

/** "Ting-ting" hai nốt nhẹ (E6 → A6). */
export function playChime() {
  const ctx = audioCtx;
  if (!ctx || ctx.state !== "running") return false;
  const t0 = ctx.currentTime;
  [1318.5, 1760].forEach((freq, i) => {
    const start = t0 + i * 0.16;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.22, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.65);
  });
  return true;
}

export type DesktopPermission =
  "granted" | "denied" | "default" | "unsupported";
const desktopPermission = (): DesktopPermission =>
  typeof Notification === "undefined" ? "unsupported" : Notification.permission;

function showDesktop(a: OrderAlert) {
  if (desktopPermission() !== "granted") return;
  try {
    const n = new Notification(a.title, {
      body: a.body,
      tag: `lf-order-${a.id}`,
      icon: "/favicon.ico",
    });
    n.onclick = () => {
      window.focus();
      window.location.href = a.href;
      n.close();
    };
  } catch {
    /* một số trình duyệt (Android) chỉ cho tạo qua service worker: bỏ qua, vẫn còn âm thanh + hộp thông báo */
  }
}

// ---------- Hook ----------

export function useNewOrderAlerts(onNew?: () => void) {
  const { user } = useAuth();
  const meId = (user as { id?: number | string } | null)?.id;
  const [prefs, setPrefsState] = useState<AlertPrefs>(DEFAULT_PREFS);
  const [permission, setPermission] =
    useState<DesktopPermission>("unsupported");
  const [toasts, setToasts] = useState<OrderAlert[]>([]);
  const [unseen, setUnseen] = useState(0);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const onNewRef = useRef(onNew);
  onNewRef.current = onNew;
  const baseTitle = useRef("");

  useEffect(() => {
    setPrefsState({
      ...DEFAULT_PREFS,
      ...read<Partial<AlertPrefs>>(PREF_KEY, {}),
    });
    setPermission(desktopPermission());
  }, []);

  const setPrefs = useCallback((patch: Partial<AlertPrefs>) => {
    setPrefsState((p) => {
      const next = { ...p, ...patch };
      write(PREF_KEY, next);
      return next;
    });
  }, []);

  const requestDesktop = useCallback(async () => {
    unlockAudio();
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setPermission(p);
    if (p === "granted") setPrefs({ desktop: true });
  }, [setPrefs]);

  const dismiss = useCallback(
    (id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)),
    [],
  );

  const test = useCallback(() => {
    unlockAudio();
    const demo: OrderAlert = {
      id: -Date.now(),
      title: "Đơn hàng mới (thử)",
      body: "Đây là thông báo thử – không có đơn thật.",
      href: "/admin/collections/orders",
    };
    // Đợi AudioContext chạy hẳn sau khi vừa mở khoá.
    setTimeout(() => playChime(), 60);
    if (prefsRef.current.desktop) showDesktop(demo);
    setToasts((ts) => [demo, ...ts].slice(0, 3));
  }, []);

  // Mở khoá âm thanh ở lần tương tác đầu tiên.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, {
      once: true,
      capture: true,
    });
    window.addEventListener("keydown", unlock, { once: true, capture: true });
    return () => {
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
    };
  }, []);

  // Theo dõi đơn mới.
  useEffect(() => {
    if (meId === undefined) return;
    let stopped = false;
    let busy = false;

    const poll = async () => {
      if (busy || stopped) return;
      busy = true;
      try {
        const stored = read<number | null>(LAST_KEY, null);
        if (stored === null) {
          // Lần đầu trên trình duyệt này: lấy đơn mới nhất làm mốc, không báo đơn cũ.
          const res = await fetch(
            "/api/orders?sort=-id&limit=1&depth=0&select[id]=true",
            { credentials: "include", cache: "no-store" },
          );
          if (!res.ok) return;
          const { docs } = (await res.json()) as { docs: { id: number }[] };
          write(LAST_KEY, Number(docs[0]?.id ?? 0));
          return;
        }
        const qs = new URLSearchParams({
          "where[id][greater_than]": String(stored),
          sort: "-id",
          limit: "10",
          depth: "0",
        });
        for (const f of [
          "orderNumber",
          "total",
          "source",
          "customer",
          "updatedBy",
        ])
          qs.set(`select[${f}]`, "true");
        const res = await fetch(`/api/orders?${qs}`, {
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) return;
        const { docs } = (await res.json()) as { docs: OrderLite[] };
        if (!docs.length) return;
        // Tab khác có thể vừa báo xong trong lúc chờ mạng → đọc lại mốc.
        const latest = read<number | null>(LAST_KEY, stored) ?? stored;
        const { lastId, alerts } = pickNewOrders(docs, latest, meId);
        if (lastId > latest) write(LAST_KEY, lastId);
        if (!alerts.length || stopped) return;

        if (prefsRef.current.sound) playChime();
        if (prefsRef.current.desktop) alerts.slice(-3).forEach(showDesktop);
        setToasts((ts) => [...alerts.slice(-3).reverse(), ...ts].slice(0, 3));
        if (document.visibilityState !== "visible" || !document.hasFocus())
          setUnseen((n) => n + alerts.length);
        onNewRef.current?.();
      } catch {
        /* mạng chập chờn: thử lại ở lượt sau */
      } finally {
        busy = false;
      }
    };

    void poll();
    const t = setInterval(() => void poll(), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        setUnseen(0);
        void poll();
      }
    };
    const onFocus = () => setUnseen(0);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    return () => {
      stopped = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
    };
  }, [meId]);

  // Tiêu đề tab nhấp nháy số đơn chưa xem.
  useEffect(() => {
    if (!baseTitle.current) baseTitle.current = document.title;
    document.title = flashTitle(document.title, unseen);
  }, [unseen]);

  // Hộp thông báo tự ẩn.
  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => setToasts((ts) => ts.slice(0, -1)), TOAST_MS);
    return () => clearTimeout(t);
  }, [toasts]);

  return { prefs, setPrefs, permission, requestDesktop, toasts, dismiss, test };
}

// ---------- UI ----------

export function OrderToasts({
  toasts,
  onDismiss,
}: {
  toasts: OrderAlert[];
  onDismiss: (id: number) => void;
}) {
  if (!toasts.length) return null;
  return (
    <div className="lf-otoasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="lf-otoast">
          <span className="lf-otoast__icon">
            <Icon name="bag" size={18} />
          </span>
          <a
            className="lf-otoast__body"
            href={t.href}
            onClick={() => onDismiss(t.id)}
          >
            <strong>{t.title}</strong>
            <small>{t.body}</small>
            <span className="lf-otoast__cta">
              Xem đơn <Icon name="arrowRight" size={12} />
            </span>
          </a>
          <button
            type="button"
            className="lf-otoast__close"
            aria-label="Đóng thông báo"
            onClick={() => onDismiss(t.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

type SettingsProps = Pick<
  ReturnType<typeof useNewOrderAlerts>,
  "prefs" | "setPrefs" | "permission" | "requestDesktop" | "test"
>;

export function OrderAlertSettings({
  prefs,
  setPrefs,
  permission,
  requestDesktop,
  test,
}: SettingsProps) {
  return (
    <div className="lf-oalert">
      <div className="lf-dropdown__label">Báo đơn hàng mới</div>
      <label className="lf-oalert__row">
        <input
          type="checkbox"
          checked={prefs.sound}
          onChange={(e) => setPrefs({ sound: e.target.checked })}
        />
        Phát âm thanh
      </label>
      {permission === "granted" ? (
        <label className="lf-oalert__row">
          <input
            type="checkbox"
            checked={prefs.desktop}
            onChange={(e) => setPrefs({ desktop: e.target.checked })}
          />
          Hiện thông báo trên máy tính
        </label>
      ) : permission === "default" ? (
        <button
          type="button"
          className="lf-btn lf-btn--primary lf-btn--sm lf-oalert__enable"
          onClick={() => void requestDesktop()}
        >
          <Icon name="bell" size={14} /> Bật thông báo trên máy tính
        </button>
      ) : permission === "denied" ? (
        <p className="lf-oalert__hint">
          Trình duyệt đang chặn thông báo. Bấm biểu tượng ổ khoá cạnh địa chỉ
          trang → Thông báo → Cho phép, rồi tải lại trang.
        </p>
      ) : (
        <p className="lf-oalert__hint">
          Trình duyệt này không hỗ trợ thông báo hệ thống; vẫn có âm thanh và
          hộp thông báo trong trang.
        </p>
      )}
      <button type="button" className="lf-oalert__test" onClick={test}>
        Thử thông báo
      </button>
      <p className="lf-oalert__hint">
        Chỉ báo khi trang Admin đang mở (có thể ở tab khác). Kiểm tra mỗi 20
        giây.
      </p>
    </div>
  );
}
