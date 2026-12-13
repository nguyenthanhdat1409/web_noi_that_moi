"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./icons";
import {
  OrderAlertSettings,
  OrderToasts,
  useNewOrderAlerts,
} from "./NewOrderAlerts";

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

const TZ = "Asia/Ho_Chi_Minh";
const timeFmt = new Intl.DateTimeFormat("vi-VN", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
});
const dateFmt = new Intl.DateTimeFormat("vi-VN", {
  timeZone: TZ,
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function todayRange() {
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const start = new Date(`${ymd}T00:00:00+07:00`);
  return {
    start: start.toISOString(),
    end: new Date(start.getTime() + 86_400_000).toISOString(),
  };
}

type Doc = Record<string, unknown> & { id: string | number };

async function load(path: string, params: Record<string, string>) {
  const p = new URLSearchParams({ limit: "4", depth: "0", ...params });
  const res = await fetch(`/api/${path}?${p}`, { credentials: "include" });
  if (!res.ok) return { docs: [] as Doc[], totalDocs: 0 };
  return (await res.json()) as { docs: Doc[]; totalDocs: number };
}

export function HeaderNotifications() {
  const [open, setOpen] = useState(false);
  const [sections, setSections] = useState<Section[] | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const { start, end } = todayRange();
      const [leads, orders, appts] = await Promise.all([
        load("leads", { "where[status][equals]": "new", sort: "-createdAt" }),
        load("orders", {
          "where[paymentStatus][equals]": "pending",
          sort: "-createdAt",
        }),
        load("appointments", {
          "where[and][0][scheduledAt][greater_than_equal]": start,
          "where[and][1][scheduledAt][less_than]": end,
          "where[and][2][status][not_equals]": "cancelled",
          sort: "scheduledAt",
        }),
      ]);
      setSections([
        {
          key: "leads",
          label: "Khách hàng mới",
          total: leads.totalDocs,
          href: "/admin/collections/leads?where[status][equals]=new",
          items: leads.docs.map((d) => ({
            id: d.id,
            icon: "userPlus",
            title: String(d.name ?? "Khách hàng"),
            sub: [
              d.phone,
              d.createdAt
                ? dateFmt.format(new Date(String(d.createdAt)))
                : null,
            ]
              .filter(Boolean)
              .join(" · "),
            href: `/admin/collections/leads/${d.id}`,
          })),
        },
        {
          key: "orders",
          label: "Đơn chờ thanh toán",
          total: orders.totalDocs,
          href: "/admin/collections/orders?where[paymentStatus][equals]=pending",
          items: orders.docs.map((d) => ({
            id: d.id,
            icon: "wallet",
            title: String(d.orderNumber ?? "Đơn hàng"),
            sub: [
              (d.customer as { name?: string } | undefined)?.name,
              typeof d.total === "number"
                ? new Intl.NumberFormat("vi-VN").format(d.total) + " ₫"
                : null,
            ]
              .filter(Boolean)
              .join(" · "),
            href: `/admin/collections/orders/${d.id}`,
          })),
        },
        {
          key: "appointments",
          label: "Lịch hẹn hôm nay",
          total: appts.totalDocs,
          href: "/admin/collections/appointments?sort=scheduledAt",
          items: appts.docs.map((d) => ({
            id: d.id,
            icon: "calendar",
            title: String(d.customerName ?? "Lịch hẹn"),
            sub: d.scheduledAt
              ? `${timeFmt.format(new Date(String(d.scheduledAt)))}${d.phone ? " · " + d.phone : ""}`
              : undefined,
            href: `/admin/collections/appointments/${d.id}`,
          })),
        },
      ]);
    } catch {
      setSections([]);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const t = setInterval(() => void refresh(), 60_000);
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      clearInterval(t);
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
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
        aria-label={total ? `Thông báo: ${total} việc cần xử lý` : "Thông báo"}
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void refresh();
        }}
      >
        <Icon name="bell" size={18} />
        {total > 0 ? (
          <span className="lf-badge">{total > 99 ? "99+" : total}</span>
        ) : null}
      </button>
      {open && (
        <div className="lf-dropdown lf-notify__panel">
          <div className="lf-dropdown__head">
            <strong>Việc cần xử lý</strong>
            <span>{total ? `${total} mục` : "Đã xong hết"}</span>
          </div>
          {alerts.permission === "default" ? (
            <button
              type="button"
              className="lf-oalert__cta"
              onClick={() => void alerts.requestDesktop()}
            >
              <Icon name="bell" size={16} />
              <span>
                <strong>Bật báo đơn hàng mới</strong>
                <small>
                  Hiện thông báo trên máy tính khi có đơn, kể cả khi đang ở tab
                  khác.
                </small>
              </span>
            </button>
          ) : null}
          {sections === null ? (
            <div className="lf-dropdown__empty">Đang tải…</div>
          ) : null}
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
                  <a
                    key={`${s.key}-${it.id}`}
                    href={it.href}
                    className="lf-dropdown__item"
                    onClick={() => setOpen(false)}
                  >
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
