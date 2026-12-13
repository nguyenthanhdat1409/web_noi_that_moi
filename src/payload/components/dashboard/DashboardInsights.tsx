"use client";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Icon, type IconName } from "../admin/icons";
import { fmtPct, type Comparison } from "../../../lib/dashboard/metrics";
import {
  fmtRange,
  PRESET_LABELS,
  PRESETS,
  vnYmd,
  addDays,
  type ChartRange,
  type Preset,
} from "../../../lib/dashboard/period";
import type {
  AlertItem,
  Breakdown,
  DashboardQuery,
  DashboardStats,
} from "../../dashboard/stats";
import { RevenueChart } from "./RevenueChart";
import {
  ActivityChart,
  BarBreakdown,
  DoughnutChart,
  Sparkline,
} from "./Charts";
import { loadChartJs } from "./ChartCanvas";
import { compactVnd, dateTimeFmt, fmtNum, timeFmt, vnd } from "./format";

// Phần số liệu của Dashboard: bộ lọc thời gian, 4 thẻ KPI, doanh thu, cảnh báo, khách theo trạng thái, lịch hẹn hôm nay.
// Lần đầu hiển thị dữ liệu server render sẵn; đổi bộ lọc / làm mới thì gọi GET /api/dashboard/stats.

const APPOINTMENT_STATUS: Record<string, string> = {
  scheduled: "Đã đặt",
  confirmed: "Đã xác nhận",
  visited: "Đã đến",
  "no-show": "Không đến",
  cancelled: "Đã huỷ",
};

const CHART_LABELS: Record<ChartRange, string> = {
  filter: "Theo bộ lọc",
  "7d": "7 ngày",
  "30d": "30 ngày",
  "12m": "12 tháng",
};

const ALERT_ICON: Record<AlertItem["key"], IconName> = {
  pendingOrders: "wallet",
  upcomingAppointments: "clock",
  leadsFollowUp: "phone",
  productsNoImage: "image",
  productsDraft: "pencil",
};

const STORAGE_KEY = "lf-dash-filter-v1";

const toQs = (q: DashboardQuery) => {
  const p = new URLSearchParams({
    preset: q.preset,
    compare: q.compare ? "1" : "0",
    chart: q.chart,
  });
  if (q.preset === "custom") {
    if (q.from) p.set("from", q.from);
    if (q.to) p.set("to", q.to);
  }
  return p.toString();
};

const between = (field: string, start: string, end: string) =>
  `where[and][0][${field}][greater_than_equal]=${encodeURIComponent(start)}&where[and][1][${field}][less_than]=${encodeURIComponent(end)}`;

// ---------- Mảnh UI nhỏ ----------

function InfoTip({
  text,
  label = "Cách tính",
}: {
  text: string;
  label?: string;
}) {
  return (
    <span
      className="lf-tip"
      tabIndex={0}
      role="button"
      aria-label={`${label}: ${text}`}
      onClick={(e) => e.preventDefault()}
    >
      <Icon name="info" size={14} />
      <span className="lf-tip__bubble" role="tooltip">
        {text}
      </span>
    </span>
  );
}

function Trend({
  c,
  money = false,
  compareOn,
}: {
  c: Comparison;
  money?: boolean;
  compareOn: boolean;
}) {
  if (!compareOn) return null;
  const pct = fmtPct(c.pct);
  const icon: IconName =
    c.direction === "up"
      ? "trendUp"
      : c.direction === "down"
        ? "trendDown"
        : "minus";
  // Kỳ trước = 0: không chia được → hiện "Mới" nếu kỳ này có số liệu, ngược lại "—".
  const text = pct ?? (c.current > 0 ? "Mới" : "0%");
  return (
    <span className="lf-trend-row">
      <span className={`lf-trend lf-trend--${c.tone}`}>
        <Icon name={icon} size={13} />
        {text}
      </span>
      <span className="lf-trend-row__prev">
        So với kỳ trước:{" "}
        <strong>{money ? vnd(c.previous) : fmtNum(c.previous)}</strong>
      </span>
    </span>
  );
}

type KpiProps = {
  icon: IconName;
  label: string;
  tip: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  trend?: React.ReactNode;
  href: string;
  cta: string;
  spark?: React.ReactNode;
};

function Kpi({
  icon,
  label,
  tip,
  value,
  hint,
  trend,
  href,
  cta,
  spark,
}: KpiProps) {
  return (
    <a className="lf-kpi" href={href}>
      <span className="lf-kpi__top">
        <span className="lf-kpi__icon">
          <Icon name={icon} size={20} />
        </span>
        <InfoTip text={tip} />
      </span>
      <span className="lf-kpi__label">{label}</span>
      <span className="lf-kpi__value">{value}</span>
      {hint ? <span className="lf-kpi__hint">{hint}</span> : null}
      {trend ? <span className="lf-kpi__trend">{trend}</span> : null}
      {spark}
      <span className="lf-kpi__cta">
        {cta} <Icon name="arrowRight" size={14} />
      </span>
    </a>
  );
}

// ---------- Component chính ----------

export function DashboardInsights({
  initial,
  initialError,
}: {
  initial: DashboardStats | null;
  initialError?: boolean;
}) {
  const [data, setData] = useState<DashboardStats | null>(initial);
  const [query, setQuery] = useState<DashboardQuery>(
    initial?.query ?? { preset: "last7", compare: true, chart: "filter" },
  );
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(
    initialError ? "Không tải được số liệu tổng quan." : null,
  );
  const [draft, setDraft] = useState<{ from: string; to: string }>(() => ({
    from: initial?.period.from ?? addDays(vnYmd(new Date()), -6),
    to: initial?.period.to ?? vnYmd(new Date()),
  }));
  const reqId = useRef(0);

  // Bắt đầu tải Chart.js ngay khi Dashboard mở, song song với việc vẽ phần còn lại.
  useEffect(() => {
    void loadChartJs();
  }, []);

  const load = useCallback(async (q: DashboardQuery) => {
    const id = ++reqId.current;
    setLoading(true);
    try {
      const res = await fetch(`/api/dashboard/stats?${toQs(q)}`, {
        credentials: "include",
        cache: "no-store",
      });
      const body = await res.json().catch(() => null);
      if (!res.ok)
        throw new Error(
          (body as { message?: string } | null)?.message || `Lỗi ${res.status}`,
        );
      if (id !== reqId.current) return; // đã có yêu cầu mới hơn
      setData(body as DashboardStats);
      setError(null);
    } catch (err) {
      if (id !== reqId.current) return;
      setError(
        err instanceof Error
          ? err.message
          : "Không tải được số liệu tổng quan.",
      );
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  // Nhớ bộ lọc gần nhất trên trình duyệt này (chỉ là tiện ích, lỗi thì bỏ qua).
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    let saved: DashboardQuery | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    } catch {
      saved = null;
    }
    const valid =
      saved && (PRESETS as readonly string[]).includes(saved.preset);
    if (valid && saved && toQs(saved) !== toQs(query)) {
      setQuery(saved);
      if (saved.preset === "custom" && saved.from && saved.to)
        setDraft({ from: saved.from, to: saved.to });
      void load(saved);
    } else if (!initial) {
      void load(query);
    }
  }, [initial, load, query]);

  const apply = (patch: Partial<DashboardQuery>) => {
    const next = { ...query, ...patch };
    setQuery(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* bỏ qua */
    }
    void load(next);
  };

  const selectPreset = (preset: Preset) => {
    if (preset === "custom") {
      apply({ preset, from: draft.from, to: draft.to, chart: "filter" });
    } else {
      apply({ preset, from: null, to: null, chart: "filter" });
    }
  };

  const compareOn = query.compare;

  return (
    <div
      className={`lf-insights${loading ? " is-loading" : ""}`}
      aria-busy={loading}
    >
      {/* ---------- Bộ lọc thời gian ---------- */}
      <section className="lf-filter lf-card">
        <div
          className="lf-seg lf-filter__presets"
          role="group"
          aria-label="Khoảng thời gian"
        >
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              className={`lf-seg__btn${query.preset === p ? " is-active" : ""}`}
              aria-pressed={query.preset === p}
              onClick={() => selectPreset(p)}
            >
              {PRESET_LABELS[p]}
            </button>
          ))}
        </div>
        {query.preset === "custom" ? (
          <form
            className="lf-filter__custom"
            onSubmit={(e) => {
              e.preventDefault();
              apply({ preset: "custom", from: draft.from, to: draft.to });
            }}
          >
            <label>
              Từ ngày
              <input
                type="date"
                value={draft.from}
                max={draft.to || undefined}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, from: e.target.value }))
                }
                required
              />
            </label>
            <label>
              Đến ngày
              <input
                type="date"
                value={draft.to}
                min={draft.from || undefined}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, to: e.target.value }))
                }
                required
              />
            </label>
            <button type="submit" className="lf-btn lf-btn--primary lf-btn--sm">
              Áp dụng
            </button>
          </form>
        ) : null}
        <div className="lf-filter__meta">
          <label className="lf-switch">
            <input
              type="checkbox"
              checked={compareOn}
              onChange={(e) => apply({ compare: e.target.checked })}
            />
            <span className="lf-switch__track" aria-hidden="true" />
            So sánh với kỳ trước
          </label>
          {data ? (
            <span className="lf-filter__range">
              {fmtRange(data.period.from, data.period.to)}
              {compareOn ? (
                <span>
                  {" "}
                  · kỳ trước{" "}
                  {fmtRange(data.period.prev.from, data.period.prev.to)}
                </span>
              ) : null}
            </span>
          ) : null}
          <span className="lf-filter__spacer" />
          {data ? (
            <span className="lf-filter__updated">
              Cập nhật lúc {dateTimeFmt.format(new Date(data.generatedAt))}
            </span>
          ) : null}
          <button
            type="button"
            className="lf-iconbtn"
            onClick={() => void load(query)}
            disabled={loading}
            title="Làm mới dữ liệu"
            aria-label="Làm mới dữ liệu"
          >
            <Icon
              name="refresh"
              size={16}
              className={loading ? "lf-spin" : undefined}
            />
          </button>
          <a
            className="lf-iconbtn"
            href={`/api/dashboard/export?${toQs(query)}`}
            title="Xuất báo cáo Excel"
            aria-label="Xuất báo cáo Excel"
            download
          >
            <Icon name="download" size={16} />
          </a>
        </div>
      </section>

      {error ? (
        <div className="lf-banner lf-banner--error" role="alert">
          <Icon name="alert" size={18} />
          <span>
            {error}
            {data ? " Đang hiển thị số liệu lần tải trước." : ""}
          </span>
          <button
            type="button"
            className="lf-link"
            onClick={() => void load(query)}
          >
            Thử lại
          </button>
        </div>
      ) : null}

      {!data ? (
        <Skeleton />
      ) : (
        <>
          <Kpis data={data} compareOn={compareOn} />

          <section className="lf-dash__split">
            <Revenue
              data={data}
              chart={query.chart}
              compareOn={compareOn}
              onChart={(chart) => apply({ chart })}
            />
            <Alerts alerts={data.alerts} />
          </section>

          <section className="lf-dash__split">
            <Activity data={data} />
            <OrderStatus data={data} />
          </section>

          <section className="lf-dash__grid">
            <LeadStatus data={data} />
            <LeadSources data={data} />
          </section>

          <section className="lf-dash__grid" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
            <TodayAppointments data={data} />
          </section>
        </>
      )}
    </div>
  );
}

function Kpis({
  data,
  compareOn,
}: {
  data: DashboardStats;
  compareOn: boolean;
}) {
  const { kpis, period } = data;
  const po = kpis.pendingOrders;
  const pr = kpis.products;
  const pts = data.activity.points;
  const sparks = useMemo(
    () => ({
      leads: pts.map((p) => p.leads),
      orders: pts.map((p) => p.orders),
      appointments: pts.map((p) => p.appointments),
    }),
    [pts],
  );
  return (
    <section className="lf-dash__kpis">
      <Kpi
        icon="userPlus"
        label="Khách hàng mới"
        tip="Số khách hàng tiềm năng được tạo trong kỳ (theo ngày tạo, giờ Việt Nam). % = (kỳ này − kỳ trước) / kỳ trước."
        value={fmtNum(kpis.leads.current)}
        hint={`trong kỳ ${fmtRange(period.from, period.to)}`}
        trend={<Trend c={kpis.leads} compareOn={compareOn} />}
        spark={<Sparkline values={sparks.leads} />}
        href={`/admin/collections/leads?${between("createdAt", period.start, period.end)}&sort=-createdAt`}
        cta="Xem khách hàng"
      />
      <Kpi
        icon="wallet"
        label="Đơn chờ thanh toán"
        tip="Số lớn: đơn đang chờ xác nhận thanh toán ở thời điểm hiện tại (không tính đơn đã huỷ), không phụ thuộc bộ lọc. Dòng so sánh: số đơn tạo trong kỳ hiện vẫn chờ thanh toán, so với kỳ trước – tăng là dấu hiệu cần chú ý (màu đỏ)."
        value={fmtNum(po.backlog)}
        hint={
          po.backlog
            ? `Đang tồn đọng · ${vnd(po.backlogTotal)}`
            : "Không có đơn tồn đọng"
        }
        trend={
          <>
            <span className="lf-kpi__sub">
              {fmtNum(po.inPeriod.current)} đơn phát sinh trong kỳ
            </span>
            <Trend c={po.inPeriod} compareOn={compareOn} />
          </>
        }
        spark={<Sparkline values={sparks.orders} color="#4f7a5a" />}
        href="/admin/collections/orders?where[and][0][paymentStatus][equals]=pending&where[and][1][status][not_equals]=cancelled&sort=createdAt"
        cta="Xử lý đơn hàng"
      />
      <Kpi
        icon="calendar"
        label="Lịch hẹn"
        tip="Số lịch hẹn có thời gian hẹn nằm trong kỳ (không tính lịch đã huỷ). % = (kỳ này − kỳ trước) / kỳ trước."
        value={fmtNum(kpis.appointments.current)}
        hint={`trong kỳ ${fmtRange(period.from, period.to)}`}
        trend={<Trend c={kpis.appointments} compareOn={compareOn} />}
        spark={<Sparkline values={sparks.appointments} color="#cfa47f" />}
        href={`/admin/collections/appointments?${between("scheduledAt", period.start, period.end)}&sort=scheduledAt`}
        cta="Xem lịch hẹn"
      />
      <Kpi
        icon="sofa"
        label="Sản phẩm đang bán"
        tip="Số sản phẩm đang xuất bản hiện tại. Hệ thống không lưu lịch sử số sản phẩm đang bán theo ngày nên không so sánh con số này; dòng so sánh là số sản phẩm mới được thêm trong kỳ."
        value={fmtNum(pr.published)}
        hint={`trên tổng ${fmtNum(pr.total)} sản phẩm`}
        trend={
          <>
            <span className="lf-kpi__sub">
              +{fmtNum(pr.added.current)} sản phẩm mới trong kỳ
            </span>
            <Trend c={pr.added} compareOn={compareOn} />
          </>
        }
        href="/admin/collections/products?where[_status][equals]=published"
        cta="Quản lý sản phẩm"
      />
    </section>
  );
}

function Revenue({
  data,
  chart,
  compareOn,
  onChart,
}: {
  data: DashboardStats;
  chart: ChartRange;
  compareOn: boolean;
  onChart: (c: ChartRange) => void;
}) {
  const r = data.revenue;
  const empty = r.total.current === 0 && (!compareOn || r.total.previous === 0);
  return (
    <div className="lf-card lf-revenue">
      <header className="lf-card__head">
        <div>
          <h3>
            Doanh thu{" "}
            <InfoTip text="Chỉ tính đơn đã xác nhận thanh toán và không bị huỷ (đơn chờ thanh toán, đã hoàn tiền không tính). Ghi nhận theo thời điểm xác nhận thanh toán, giờ Việt Nam." />
          </h3>
          <p>{fmtRange(r.period.from, r.period.to)}</p>
        </div>
        <div
          className="lf-seg lf-tabs"
          role="group"
          aria-label="Phạm vi biểu đồ"
        >
          {(Object.keys(CHART_LABELS) as ChartRange[]).map((c) => (
            <button
              key={c}
              type="button"
              className={`lf-seg__btn${chart === c ? " is-active" : ""}`}
              aria-pressed={chart === c}
              onClick={() => onChart(c)}
            >
              {CHART_LABELS[c]}
            </button>
          ))}
        </div>
      </header>
      <div className="lf-revenue__summary">
        <div>
          <span className="lf-revenue__total" title={vnd(r.total.current)}>
            {vnd(r.total.current)}
          </span>
          <span className="lf-revenue__orders">
            {fmtNum(r.orders.current)} đơn đã thanh toán
          </span>
        </div>
        {compareOn ? <Trend c={r.total} money compareOn /> : null}
      </div>
      {empty ? (
        <div className="lf-empty lf-empty--chart">
          <Icon name="wallet" size={28} />
          <span>
            Chưa có doanh thu đã thanh toán trong khoảng thời gian này.
          </span>
        </div>
      ) : (
        <>
          <div className="lf-legend">
            <span>
              <i className="lf-legend__line" /> Kỳ này
            </span>
            {compareOn ? (
              <span>
                <i className="lf-legend__line lf-legend__line--prev" /> Kỳ trước
                ({fmtRange(r.period.prev.from, r.period.prev.to)})
              </span>
            ) : null}
            <span className="lf-legend__peak">
              Cao nhất:{" "}
              {compactVnd(Math.max(0, ...r.current.map((p) => p.value)))} ₫
            </span>
          </div>
          <RevenueChart
            current={r.current}
            previous={r.previous}
            granularity={r.period.granularity}
            showPrevious={compareOn}
          />
        </>
      )}
    </div>
  );
}

function Alerts({ alerts }: { alerts: AlertItem[] }) {
  return (
    <div className="lf-card lf-alerts">
      <header className="lf-card__head">
        <div>
          <h3>Cần bạn xử lý</h3>
          <p>
            {alerts.length
              ? `${alerts.length} nhóm việc cần ưu tiên`
              : "Cập nhật theo thời gian thực"}
          </p>
        </div>
      </header>
      {alerts.length === 0 ? (
        <div className="lf-empty lf-empty--ok">
          <Icon name="check" size={28} />
          <span>Không có việc tồn đọng. Mọi thứ đều ổn!</span>
        </div>
      ) : (
        <ul className="lf-alerts__list">
          {alerts.map((a) => (
            <li key={a.key}>
              <a href={a.href} className={`lf-alert lf-alert--${a.tone}`}>
                <span className="lf-alert__icon">
                  <Icon name={ALERT_ICON[a.key]} size={18} />
                </span>
                <span className="lf-alert__body">
                  <strong>{a.title}</strong>
                  <small>{a.description}</small>
                </span>
                <span className="lf-alert__count">{fmtNum(a.count)}</span>
                <Icon name="arrowRight" size={14} className="lf-alert__go" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LeadStatus({ data }: { data: DashboardStats }) {
  const total = data.leadStatus.reduce((a, s) => a + s.count, 0);
  const pct = (n: number) =>
    total
      ? `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format((n / total) * 100)}%`
      : "0%";
  return (
    <div className="lf-card">
      <header className="lf-card__head">
        <div>
          <h3>
            Khách hàng theo trạng thái{" "}
            <InfoTip text="Toàn bộ khách hàng tiềm năng hiện có (không phụ thuộc bộ lọc thời gian). % = số khách của trạng thái / tổng số khách." />
          </h3>
          <p>{fmtNum(total)} khách hàng tiềm năng</p>
        </div>
        <a className="lf-link" href="/admin/collections/leads">
          Xem tất cả <Icon name="arrowRight" size={14} />
        </a>
      </header>
      {total === 0 ? (
        <div className="lf-empty">
          <Icon name="users" size={28} />
          <span>Chưa có khách hàng tiềm năng.</span>
        </div>
      ) : (
        <>
          <div className="lf-donutwrap">
            <DoughnutChart
              items={data.leadStatus}
              label="Tỉ lệ khách hàng theo trạng thái"
              centerLabel="khách hàng"
            />
            <ul className="lf-statuslist">
              {data.leadStatus.map((s) => (
                <li key={s.value}>
                  <a
                    href={`/admin/collections/leads?where[status][equals]=${s.value}`}
                    title={`Xem khách hàng "${s.label}"`}
                  >
                    <span className="lf-dot" style={{ background: s.color }} />
                    {s.label}
                    <strong>{fmtNum(s.count)}</strong>
                    <em>{pct(s.count)}</em>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

function Activity({ data }: { data: DashboardStats }) {
  const pts = data.activity.points;
  const sum = (k: "leads" | "appointments" | "orders") =>
    pts.reduce((a, p) => a + p[k], 0);
  const empty = !pts.some((p) => p.leads || p.appointments || p.orders);
  return (
    <div className="lf-card lf-activity">
      <header className="lf-card__head">
        <div>
          <h3>
            Hoạt động theo{" "}
            {data.activity.granularity === "month" ? "tháng" : "ngày"}{" "}
            <InfoTip text="Theo bộ lọc thời gian. Khách mới: theo ngày tạo. Lịch hẹn: theo thời gian hẹn (không tính lịch đã huỷ). Đơn hàng mới: theo ngày tạo đơn (không tính đơn đã huỷ)." />
          </h3>
          <p>
            {fmtNum(sum("leads"))} khách mới · {fmtNum(sum("appointments"))}{" "}
            lịch hẹn · {fmtNum(sum("orders"))} đơn mới
          </p>
        </div>
      </header>
      {empty ? (
        <div className="lf-empty lf-empty--chart">
          <Icon name="calendar" size={28} />
          <span>Chưa có hoạt động nào trong khoảng thời gian này.</span>
        </div>
      ) : (
        <ActivityChart points={pts} granularity={data.activity.granularity} />
      )}
    </div>
  );
}

function BreakdownList({
  items,
  href,
}: {
  items: Breakdown;
  href: (value: string) => string;
}) {
  const total = items.reduce((a, s) => a + s.count, 0);
  const pct = (n: number) =>
    total
      ? `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format((n / total) * 100)}%`
      : "0%";
  return (
    <ul className="lf-statuslist">
      {items.map((s) => (
        <li key={s.value}>
          <a href={href(s.value)} title={`Xem "${s.label}"`}>
            <span className="lf-dot" style={{ background: s.color }} />
            {s.label}
            <strong>{fmtNum(s.count)}</strong>
            <em>{pct(s.count)}</em>
          </a>
        </li>
      ))}
    </ul>
  );
}

function OrderStatus({ data }: { data: DashboardStats }) {
  const total = data.orderStatus.reduce((a, s) => a + s.count, 0);
  const { start, end } = data.period;
  return (
    <div className="lf-card lf-orderstatus">
      <header className="lf-card__head">
        <div>
          <h3>
            Đơn hàng theo trạng thái{" "}
            <InfoTip text="Các đơn được tạo trong khoảng thời gian của bộ lọc, chia theo trạng thái xử lý hiện tại." />
          </h3>
          <p>{fmtNum(total)} đơn tạo trong kỳ</p>
        </div>
      </header>
      {total === 0 ? (
        <div className="lf-empty">
          <Icon name="bag" size={28} />
          <span>Chưa có đơn hàng nào trong kỳ.</span>
        </div>
      ) : (
        <>
          <div className="lf-donutwrap">
            <DoughnutChart
              items={data.orderStatus}
              label="Tỉ lệ đơn hàng theo trạng thái"
              centerLabel="đơn hàng"
            />
            <BreakdownList
              items={data.orderStatus}
              href={(v) =>
                `/admin/collections/orders?${between("createdAt", start, end)}&where[and][2][status][equals]=${v}&sort=-createdAt`
              }
            />
          </div>
        </>
      )}
    </div>
  );
}

function LeadSources({ data }: { data: DashboardStats }) {
  const total = data.leadSources.reduce((a, s) => a + s.count, 0);
  const { start, end } = data.period;
  return (
    <div className="lf-card">
      <header className="lf-card__head">
        <div>
          <h3>
            Nguồn khách hàng{" "}
            <InfoTip text="Khách hàng tiềm năng mới trong khoảng thời gian của bộ lọc, chia theo kênh. Khách chưa ghi nguồn tính vào “Khác”." />
          </h3>
          <p>{fmtNum(total)} khách mới trong kỳ</p>
        </div>
        <a
          className="lf-link"
          href={`/admin/collections/leads?${between("createdAt", start, end)}&sort=-createdAt`}
        >
          Xem <Icon name="arrowRight" size={14} />
        </a>
      </header>
      {total === 0 ? (
        <div className="lf-empty">
          <Icon name="userPlus" size={28} />
          <span>Chưa có khách hàng mới trong kỳ.</span>
        </div>
      ) : (
        <BarBreakdown
          items={data.leadSources}
          label="Số khách hàng mới theo nguồn"
        />
      )}
    </div>
  );
}

function TodayAppointments({ data }: { data: DashboardStats }) {
  const list = data.today.appointments;
  return (
    <div className="lf-card">
      <header className="lf-card__head">
        <div>
          <h3>Lịch hẹn hôm nay</h3>
          <p>{list.length ? `${list.length} cuộc hẹn` : "Chưa có cuộc hẹn"}</p>
        </div>
        <a
          className="lf-link"
          href="/admin/collections/appointments?sort=-scheduledAt"
        >
          Xem toàn bộ lịch hẹn <Icon name="arrowRight" size={14} />
        </a>
      </header>
      {list.length === 0 ? (
        <div className="lf-empty">
          <Icon name="calendar" size={28} />
          <span>Không có lịch hẹn nào hôm nay.</span>
        </div>
      ) : (
        <ul className="lf-agenda">
          {list.map((a) => (
            <li key={a.id}>
              <a href={`/admin/collections/appointments/${a.id}`}>
                <span className="lf-agenda__time">
                  {a.scheduledAt
                    ? timeFmt.format(new Date(a.scheduledAt))
                    : "--:--"}
                </span>
                <span className="lf-agenda__who">
                  <strong>{a.customerName}</strong>
                  {a.phone ? (
                    <small>
                      <Icon name="phone" size={11} /> {a.phone}
                    </small>
                  ) : null}
                </span>
                <span className={`lf-chip lf-chip--${a.status}`}>
                  {APPOINTMENT_STATUS[a.status] ?? a.status}
                </span>
                <span className="lf-agenda__more">
                  Chi tiết <Icon name="arrowRight" size={12} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="lf-skeleton" aria-label="Đang tải số liệu">
      <div className="lf-dash__kpis">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="lf-skel lf-skel--kpi" />
        ))}
      </div>
      <div className="lf-dash__split">
        <div className="lf-skel lf-skel--chart" />
        <div className="lf-skel lf-skel--chart" />
      </div>
    </div>
  );
}

export default DashboardInsights;
