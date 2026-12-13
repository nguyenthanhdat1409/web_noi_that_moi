"use client";
import React, { useCallback } from "react";
import type { ChartConfiguration, ScriptableContext } from "chart.js";
import { fmtBucket, type Granularity } from "../../../lib/dashboard/period";
import type { ActivityPoint, Breakdown } from "../../dashboard/stats";
import { ChartCanvas, alpha, token } from "./ChartCanvas";
import { fmtNum } from "./format";

const pct = (n: number, total: number) =>
  total
    ? `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format((n / total) * 100)}%`
    : "0%";

/** Khách mới / lịch hẹn / đơn mới theo từng ngày (tháng) của bộ lọc – cột nhóm bo góc. */
export function ActivityChart({
  points,
  granularity,
}: {
  points: ActivityPoint[];
  granularity: Granularity;
}) {
  const config = useCallback((): ChartConfiguration => {
    const series = [
      {
        key: "leads" as const,
        label: "Khách mới",
        color: token("--lf-wood", "#8b542f"),
      },
      {
        key: "appointments" as const,
        label: "Lịch hẹn",
        color: token("--lf-wood-300", "#cfa47f"),
      },
      {
        key: "orders" as const,
        label: "Đơn hàng mới",
        color: token("--lf-success", "#4f7a5a"),
      },
    ];
    return {
      type: "bar",
      data: {
        labels: points.map((p) => fmtBucket(p.key, granularity)),
        datasets: series.map((s) => ({
          label: s.label,
          data: points.map((p) => p[s.key]),
          backgroundColor: alpha(s.color, 0.85),
          hoverBackgroundColor: s.color,
          borderRadius: 6,
          borderSkipped: false,
          maxBarThickness: 18,
          categoryPercentage: 0.7,
          barPercentage: 0.9,
        })),
      },
      options: {
        interaction: { mode: "index", intersect: false },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { maxRotation: 0, autoSkipPadding: 14 },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: token("--lf-line", "#ece5dc") },
            ticks: { precision: 0, maxTicksLimit: 5 },
          },
        },
        plugins: {
          legend: {
            display: true,
            position: "top",
            align: "end",
            labels: {
              usePointStyle: true,
              pointStyle: "rectRounded",
              boxWidth: 8,
              boxHeight: 8,
              padding: 14,
            },
          },
          tooltip: {
            callbacks: {
              title: (items) =>
                points[items[0]?.dataIndex ?? 0]
                  ? fmtBucket(points[items[0].dataIndex].key, granularity, true)
                  : "",
              label: (item) =>
                ` ${item.dataset.label}: ${fmtNum(Number(item.raw))}`,
            },
          },
        },
      },
    };
  }, [points, granularity]);

  return (
    <ChartCanvas
      config={config}
      height={330}
      label="Biểu đồ khách mới, lịch hẹn và đơn hàng mới theo thời gian"
    />
  );
}

/** Biểu đồ vành khuyên, tổng ở giữa. */
export function DoughnutChart({
  items,
  label,
  centerLabel,
}: {
  items: Breakdown;
  label: string;
  centerLabel: string;
}) {
  const total = items.reduce((a, s) => a + s.count, 0);
  const config = useCallback((): ChartConfiguration => {
    const surface = token("--lf-surface", "#ffffff");
    const cfg: ChartConfiguration<"doughnut"> = {
      type: "doughnut",
      data: {
        labels: items.map((s) => s.label),
        datasets: [
          {
            data: items.map((s) => s.count),
            backgroundColor: items.map((s) => s.color),
            hoverBackgroundColor: items.map((s) => s.color),
            borderColor: surface,
            borderWidth: 3,
            hoverOffset: 8,
            borderRadius: 4,
          },
        ],
      },
      options: {
        cutout: "70%",
        layout: { padding: 8 },
        plugins: {
          tooltip: {
            callbacks: {
              label: (item) =>
                ` ${item.label}: ${fmtNum(Number(item.raw))} (${pct(Number(item.raw), total)})`,
            },
          },
        },
      },
    };
    return cfg as unknown as ChartConfiguration;
  }, [items, total]);

  return (
    <ChartCanvas
      config={config}
      height={200}
      label={label}
      className="lf-donut"
    >
      <span className="lf-donut__center" aria-hidden="true">
        <strong>{fmtNum(total)}</strong>
        <small>{centerLabel}</small>
      </span>
    </ChartCanvas>
  );
}

/** Thanh ngang xếp hạng (vd. nguồn khách), giá trị lớn nhất ở trên. */
export function BarBreakdown({
  items,
  label,
}: {
  items: Breakdown;
  label: string;
}) {
  const total = items.reduce((a, s) => a + s.count, 0);
  const config = useCallback((): ChartConfiguration => {
    const sorted = [...items].sort((a, b) => b.count - a.count);
    return {
      type: "bar",
      data: {
        labels: sorted.map((s) => s.label),
        datasets: [
          {
            data: sorted.map((s) => s.count),
            backgroundColor: sorted.map((s) => alpha(s.color, 0.85)),
            hoverBackgroundColor: sorted.map((s) => s.color),
            borderRadius: 999,
            borderSkipped: false,
            barThickness: 14,
          },
        ],
      },
      options: {
        indexAxis: "y",
        scales: {
          x: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: token("--lf-line", "#ece5dc") },
            ticks: { precision: 0, maxTicksLimit: 5 },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: token("--lf-ink-2", "#4b423b") },
          },
        },
        plugins: {
          tooltip: {
            callbacks: {
              label: (item) =>
                ` ${fmtNum(Number(item.raw))} khách (${pct(Number(item.raw), total)})`,
            },
          },
        },
      },
    };
  }, [items, total]);

  return (
    <ChartCanvas
      config={config}
      height={Math.max(160, items.length * 34 + 30)}
      label={label}
    />
  );
}

/** Đường nhỏ trong thẻ KPI: xu hướng trong kỳ, không trục, không tooltip. */
export function Sparkline({
  values,
  color,
}: {
  values: number[];
  color?: string;
}) {
  const config = useCallback((): ChartConfiguration => {
    const c = color ?? token("--lf-wood", "#8b542f");
    return {
      type: "line",
      data: {
        labels: values.map((_, i) => i),
        datasets: [
          {
            data: values,
            borderColor: c,
            borderWidth: 2,
            tension: 0.4,
            pointRadius: 0,
            fill: "origin",
            backgroundColor: (ctx: ScriptableContext<"line">) => {
              const area = ctx.chart.chartArea;
              if (!area) return alpha(c, 0.1);
              const g = ctx.chart.ctx.createLinearGradient(
                0,
                area.top,
                0,
                area.bottom,
              );
              g.addColorStop(0, alpha(c, 0.22));
              g.addColorStop(1, alpha(c, 0));
              return g;
            },
          },
        ],
      },
      options: {
        events: [],
        layout: { padding: { top: 3, bottom: 1 } },
        scales: {
          x: { display: false },
          y: {
            display: false,
            beginAtZero: true,
            suggestedMax: Math.max(1, ...values) * 1.1,
          },
        },
        plugins: { tooltip: { enabled: false } },
      },
    };
  }, [values, color]);

  if (values.length < 2) return null;
  return (
    <ChartCanvas
      config={config}
      height={40}
      label="Xu hướng trong kỳ"
      className="lf-spark"
    />
  );
}
