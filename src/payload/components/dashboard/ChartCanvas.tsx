"use client";
import React, { useEffect, useRef } from "react";
import type { Chart as ChartType, ChartConfiguration } from "chart.js";

// Lớp bọc Chart.js cho Dashboard admin.
// - Thư viện chỉ tải (import động) khi Dashboard hiển thị, không nằm trong bundle chung của admin.
// - Chỉ đăng ký các phần dùng tới (line / bar / doughnut) để chunk nhỏ.
// - Đổi dữ liệu (bộ lọc, làm mới) → cập nhật biểu đồ hiện có để có hiệu ứng chuyển, không vẽ lại từ đầu.
// - Khung giữ sẵn chiều cao nên không nhảy bố cục lúc thư viện đang tải.

let lib: Promise<typeof import("chart.js")> | null = null;

export function loadChartJs() {
  lib ??= import("chart.js").then((m) => {
    m.Chart.register(
      m.LineController,
      m.BarController,
      m.DoughnutController,
      m.LineElement,
      m.BarElement,
      m.ArcElement,
      m.PointElement,
      m.CategoryScale,
      m.LinearScale,
      m.Filler,
      m.Tooltip,
      m.Legend,
    );
    const d = m.Chart.defaults;
    const root = getComputedStyle(document.documentElement);
    d.font.family =
      getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
    d.font.size = 12;
    d.color = root.getPropertyValue("--lf-muted").trim() || "#85786b";
    d.borderColor = root.getPropertyValue("--lf-line").trim() || "#ece5dc";
    d.maintainAspectRatio = false;
    d.plugins.legend.display = false;
    const tip = d.plugins.tooltip;
    tip.backgroundColor = "rgba(41, 37, 34, 0.94)";
    tip.titleColor = "#fff";
    tip.bodyColor = "#f3ede5";
    tip.padding = 10;
    tip.cornerRadius = 10;
    tip.boxPadding = 4;
    tip.usePointStyle = true;
    tip.titleFont = { weight: 600 };
    // Sửa từng thuộc tính: gán đè cả object animation làm mất các giá trị mặc định nội bộ của Chart.js.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      d.animation = false;
    else if (d.animation) {
      d.animation.duration = 700;
      d.animation.easing = "easeOutQuart";
    }
    return m;
  });
  return lib;
}

/** Màu từ token CSS của admin (custom.scss), có giá trị dự phòng khi chạy ngoài trình duyệt. */
export function token(name: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    fallback
  );
}

/** "#8b542f" → "rgba(139, 84, 47, a)". */
export function alpha(hex: string, a: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

type Props = {
  /** Tạo cấu hình mới mỗi khi dữ liệu đổi (gọi trong useMemo / useCallback ở component cha). */
  config: () => ChartConfiguration;
  height: number;
  label: string;
  className?: string;
  children?: React.ReactNode;
};

export function ChartCanvas({
  config,
  height,
  label,
  className,
  children,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<ChartType | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  // Tạo biểu đồ một lần.
  useEffect(() => {
    let alive = true;
    void loadChartJs().then(({ Chart }) => {
      if (!alive || !canvasRef.current) return;
      chartRef.current = new Chart(canvasRef.current, configRef.current());
    });
    return () => {
      alive = false;
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, []);

  // Dữ liệu / tuỳ chọn đổi → cập nhật tại chỗ (Chart.js tự chuyển động giữa giá trị cũ và mới).
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const next = config();
    chart.data = next.data;
    if (next.options) chart.options = next.options;
    chart.update();
  }, [config]);

  return (
    <div
      className={`lf-cjs${className ? ` ${className}` : ""}`}
      style={{ height }}
    >
      <canvas ref={canvasRef} role="img" aria-label={label} />
      {children}
    </div>
  );
}
