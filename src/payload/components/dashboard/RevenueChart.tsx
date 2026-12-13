"use client";
import { useCallback } from "react";
import type { ChartConfiguration } from "chart.js";
import { fmtBucket, type Granularity } from "../../../lib/dashboard/period";
import type { SeriesPoint } from "../../../lib/dashboard/metrics";
import { ChartCanvas, alpha, token } from "./ChartCanvas";
import { compactVnd, fmtNum, vnd } from "./format";

// Doanh thu (Chart.js): đường kỳ này (nâu gỗ, vùng tô chuyển màu), đường kỳ trước (taupe, nét đứt),
// cột mờ = số đơn đã thanh toán mỗi mốc (trục phải). Hai kỳ căn theo thứ tự mốc.

type Props = {
  current: SeriesPoint[];
  previous: SeriesPoint[];
  granularity: Granularity;
  showPrevious: boolean;
};

export function RevenueChart({
  current,
  previous,
  granularity,
  showPrevious,
}: Props) {
  const config = useCallback((): ChartConfiguration => {
    const wood = token("--lf-wood", "#8b542f");
    const taupe = token("--lf-taupe", "#a89a8b");
    const sand = token("--lf-wood-200", "#e4cbb2");
    const prev = showPrevious ? previous : [];
    const n = Math.max(current.length, prev.length);
    const labels = Array.from({ length: n }, (_, i) =>
      current[i] ? fmtBucket(current[i].key, granularity) : "",
    );

    return {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            type: "line",
            label: "Kỳ này",
            data: current.map((p) => p.value),
            borderColor: wood,
            borderWidth: 2.5,
            tension: 0.35,
            fill: "origin",
            backgroundColor: (ctx) => {
              const { chart } = ctx;
              const area = chart.chartArea;
              if (!area) return alpha(wood, 0.12);
              const g = chart.ctx.createLinearGradient(
                0,
                area.top,
                0,
                area.bottom,
              );
              g.addColorStop(0, alpha(wood, 0.24));
              g.addColorStop(1, alpha(wood, 0));
              return g;
            },
            pointRadius: current.length === 1 ? 4 : 0,
            pointHoverRadius: 5,
            pointBackgroundColor: wood,
            pointBorderColor: "#fff",
            pointBorderWidth: 2,
            yAxisID: "y",
            order: 1,
          },
          ...(prev.length
            ? [
                {
                  type: "line" as const,
                  label: "Kỳ trước",
                  data: prev.map((p) => p.value),
                  borderColor: taupe,
                  borderWidth: 1.75,
                  borderDash: [5, 5],
                  tension: 0.35,
                  fill: false,
                  pointRadius: 0,
                  pointHoverRadius: 4,
                  pointBackgroundColor: taupe,
                  yAxisID: "y",
                  order: 2,
                },
              ]
            : []),
          {
            type: "bar",
            label: "Số đơn",
            data: current.map((p) => p.count),
            backgroundColor: alpha(sand, 0.55),
            hoverBackgroundColor: sand,
            borderRadius: 6,
            maxBarThickness: 22,
            yAxisID: "y1",
            order: 3,
          },
        ],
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
            ticks: { maxTicksLimit: 5, callback: (v) => compactVnd(Number(v)) },
          },
          y1: {
            position: "right",
            beginAtZero: true,
            border: { display: false },
            grid: { display: false },
            ticks: {
              maxTicksLimit: 5,
              precision: 0,
              callback: (v) => `${v} đơn`,
            },
            // Cột số đơn chỉ chiếm phần dưới biểu đồ để không che đường doanh thu.
            suggestedMax: Math.max(1, ...current.map((p) => p.count)) * 2.2,
          },
        },
        plugins: {
          tooltip: {
            callbacks: {
              title: (items) => {
                const i = items[0]?.dataIndex ?? 0;
                return current[i]
                  ? fmtBucket(current[i].key, granularity, true)
                  : "";
              },
              label: (item) => {
                const i = item.dataIndex;
                if (item.dataset.label === "Số đơn")
                  return ` ${fmtNum(Number(item.raw))} đơn đã thanh toán`;
                if (item.dataset.label === "Kỳ trước")
                  return ` Kỳ trước (${prev[i] ? fmtBucket(prev[i].key, granularity, true) : ""}): ${vnd(Number(item.raw))}`;
                return ` Kỳ này: ${vnd(Number(item.raw))}`;
              },
            },
          },
        },
      },
    };
  }, [current, previous, granularity, showPrevious]);

  return (
    <ChartCanvas
      config={config}
      height={260}
      label="Biểu đồ doanh thu kỳ này so với kỳ trước và số đơn đã thanh toán"
      className="lf-chart"
    />
  );
}
