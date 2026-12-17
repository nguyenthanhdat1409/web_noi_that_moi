'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from './icons';
import { OrderAlertSettings, OrderToasts, useNewOrderAlerts } from './NewOrderAlerts';

// Chuông thông báo: việc cần xử lý (khách mới, đơn chờ thanh toán, lịch hẹn hôm nay).
// Đọc qua REST API có sẵn nên tự tuân theo phân quyền Admin / Sale.
type Item = {
  id: string | number;
  title: string;
  sub?: string;
  href: string;
  icon: IconName;
};
type Section = {
  key: string;
  label: string;
  total: number;
  href: string;
  items: Item[];
};

const TZ = 'Asia/Ho_Chi_Minh';
const timeFmt = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TZ,
  hour: '2-digit',
  minute: '2-digit',
});
const dateFmt = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TZ,
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

type Doc = Record<string, unknown> & { id: string | number };
type List = { docs: Doc[]; totalDocs: number };
type Payload = { leads: List; orders: List; appointments: List };

// Admin dựng lại thanh trên ở mỗi lần chuyển trang → component này mount lại liên tục.
// Giữ kết quả gần nhất ở cấp module để chuyển trang không phải gọi API lại ngay (làm mới sau FRESH_MS,
// mỗi 60 giây, khi bấm chuông hoặc khi có đơn mới). Cả 3 mục lấy qua MỘT request /api/admin-notifications.
const FRESH_MS = 30_000;
let cache: { at: number; sections: Section[] } | null = null;
let inflight: Promise<Section[]> | null = null;

function toSections(data: Payload): Section[] {
  const { leads, orders, appointments: appts } = data;
  return [
    {
      key: 'leads',
      label: 'Khách hàng mới',
      total: leads.totalDocs,
      href: '/admin/collections/leads?where[status][equals]=new',
      items: leads.docs.map((d) => ({
        id: d.id,
        icon: 'userPlus',
        title: String(d.name ?? 'Khách hàng'),
        sub: [d.phone, d.createdAt ? dateFmt.format(new Date(String(d.createdAt))) : null].filter(Boolean).join(' · '),
        href: `/admin/collections/leads/${d.id}`,
      })),
    },
    {
      key: 'orders',
      label: 'Đơn chờ thanh toán',
      total: orders.totalDocs,
      href: '/admin/collections/orders?where[paymentStatus][equals]=pending',
      items: orders.docs.map((d) => ({
        id: d.id,
        icon: 'wallet',
        title: String(d.orderNumber ?? 'Đơn hàng'),
        sub: [(d.customer as { name?: string } | undefined)?.name, typeof d.total === 'number' ? new Intl.NumberFormat('vi-VN').format(d.total) + ' ₫' : null]
          .filter(Boolean)
          .join(' · '),
        href: `/admin/collections/orders/${d.id}`,
      })),
    },
    {
      key: 'appointments',
      label: 'Lịch hẹn hôm nay',
      total: appts.totalDocs,
      href: '/admin/collections/appointments?sort=scheduledAt',
      items: appts.docs.map((d) => ({
        id: d.id,
        icon: 'calendar',
        title: String(d.customerName ?? 'Lịch hẹn'),
        sub: d.scheduledAt ? `${timeFmt.format(new Date(String(d.scheduledAt)))}${d.phone ? ' · ' + d.phone : ''}` : undefined,
        href: `/admin/collections/appointments/${d.id}`,
      })),
    },
  ];
}

function fetchSections(): Promise<Section[]> {
  // Nhiều nơi gọi cùng lúc (mount + đơn mới) → dùng chung một request.
  inflight ??= fetch('/api/admin-notifications', { credentials: 'include', cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) throw new Error(String(res.status));
      const sections = toSections((await res.json()) as Payload);
      cache = { at: Date.now(), sections };
      return sections;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function HeaderNotifications() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const [sections, setSectionsState] = useState<Section[] | null>(() => cache?.sections ?? null);
  const refresh = useCallback(async (force = true) => {
    if (!force && cache && Date.now() - cache.at < FRESH_MS) {
      setSectionsState(cache.sections);
      return;
    }
    try {
      setSectionsState(await fetchSections());
    } catch {
      setSectionsState((prev) => prev ?? []);
    }
  }, []);

  useEffect(() => {
    void refresh(false);
    const t = setInterval(() => void refresh(), 60_000);
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      clearInterval(t);
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [refresh]);

  // Đơn mới → làm mới danh sách chuông ngay, không chờ lượt 60 giây.
  const alerts = useNewOrderAlerts(() => void refresh());

  const total = (sections ?? []).reduce((s, x) => s + x.total, 0);

  return (
    <div className="lf-notify" ref={ref}>
      <button
        type="button"
        className="lf-icon-btn"
        aria-label={total ? `Thông báo: ${total} việc cần xử lý` : 'Thông báo'}
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void refresh();
        }}
      >
        <Icon name="bell" size={18} />
        {total > 0 ? <span className="lf-badge">{total > 99 ? '99+' : total}</span> : null}
      </button>
      {open && (
        <div className="lf-dropdown lf-notify__panel">
          <div className="lf-dropdown__head">
            <strong>Việc cần xử lý</strong>
            <span>{total ? `${total} mục` : 'Đã xong hết'}</span>
          </div>
          {alerts.permission === 'default' ? (
            <button type="button" className="lf-oalert__cta" onClick={() => void alerts.requestDesktop()}>
              <Icon name="bell" size={16} />
              <span>
                <strong>Bật báo đơn hàng mới</strong>
                <small>Hiện thông báo trên máy tính khi có đơn, kể cả khi đang ở tab khác.</small>
              </span>
            </button>
          ) : null}
          {sections === null ? <div className="lf-dropdown__empty">Đang tải…</div> : null}
          {sections && total === 0 ? (
            <div className="lf-dropdown__empty">
              <Icon name="inbox" size={22} />
              Không có việc nào đang chờ.
            </div>
          ) : null}
          {(sections ?? [])
            .filter((s) => s.total > 0)
            .map((s) => (
              <div key={s.key} className="lf-notify__section">
                <div className="lf-dropdown__label">
                  {s.label}
                  <a href={s.href} onClick={() => setOpen(false)}>
                    Xem {s.total} <Icon name="arrowRight" size={12} />
                  </a>
                </div>
                {s.items.map((it) => (
                  <a key={`${s.key}-${it.id}`} href={it.href} className="lf-dropdown__item" onClick={() => setOpen(false)}>
                    <span className="lf-dropdown__icon">
                      <Icon name={it.icon} size={16} />
                    </span>
                    <span className="lf-dropdown__text">
                      <strong>{it.title}</strong>
                      {it.sub ? <small>{it.sub}</small> : null}
                    </span>
                  </a>
                ))}
              </div>
            ))}
          <div className="lf-notify__section">
            <OrderAlertSettings {...alerts} />
          </div>
        </div>
      )}
      <OrderToasts toasts={alerts.toasts} onDismiss={alerts.dismiss} />
    </div>
  );
}

export default HeaderNotifications;
