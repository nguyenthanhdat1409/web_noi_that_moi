// Phép tính so sánh kỳ và gom doanh thu theo mốc thời gian (thuần logic, không phụ thuộc UI/DB).
import { buckets, type Granularity } from './period';

/** Chiều "tốt" của chỉ số: tăng là tốt (khách mới, doanh thu) hay tăng là đáng lưu ý (đơn chờ thanh toán). */
export type Polarity = 'up-good' | 'up-bad' | 'neutral';
export type Tone = 'positive' | 'negative' | 'neutral';
export type Direction = 'up' | 'down' | 'flat';

export type Comparison = {
  current: number;
  previous: number;
  delta: number;
  /** % thay đổi; null khi kỳ trước = 0 (không chia được) – UI hiển thị "Mới" hoặc "—". */
  pct: number | null;
  direction: Direction;
  tone: Tone;
};

export function compare(current: number, previous: number, polarity: Polarity = 'up-good'): Comparison {
  const cur = Number.isFinite(current) ? current : 0;
  const prev = Number.isFinite(previous) ? previous : 0;
  const delta = cur - prev;
  const pct = prev === 0 ? null : (delta / Math.abs(prev)) * 100;
  const direction: Direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  let tone: Tone = 'neutral';
  if (direction !== 'flat' && polarity !== 'neutral') {
    const good = (direction === 'up') === (polarity === 'up-good');
    tone = good ? 'positive' : 'negative';
  }
  return { current: cur, previous: prev, delta, pct, direction, tone };
}

/** "+12,5%", "−3%", "0%"; null → null. */
export function fmtPct(pct: number | null): string | null {
  if (pct === null) return null;
  const abs = Math.abs(pct);
  const n = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: abs < 10 ? 1 : 0 }).format(abs);
  if (abs === 0 || n === '0') return '0%';
  return `${pct > 0 ? '+' : '−'}${n}%`;
}

export type RevenueOrder = { total?: number | null; paymentConfirmedAt?: string | null; createdAt?: string | null };

/** Thời điểm ghi nhận doanh thu: lúc xác nhận thanh toán; đơn cũ chưa có mốc này thì lấy ngày tạo đơn. */
export function revenueTime(o: RevenueOrder): number | null {
  const t = Date.parse(String(o.paymentConfirmedAt || o.createdAt || ''));
  return Number.isFinite(t) ? t : null;
}

export type SeriesPoint = { key: string; value: number; count: number };

/** Gom tổng tiền các đơn vào từng ngày / tháng của khoảng [from, to]. */
export function revenueSeries(orders: RevenueOrder[], from: string, to: string, granularity: Granularity): SeriesPoint[] {
  const bs = buckets(from, to, granularity);
  const points = bs.map((b) => ({ key: b.key, value: 0, count: 0 }));
  if (!bs.length) return points;
  const lo = bs[0].start;
  const hi = bs[bs.length - 1].end;
  for (const o of orders) {
    const t = revenueTime(o);
    if (t === null || t < lo || t >= hi) continue;
    // Số mốc nhỏ (≤ 62 ngày hoặc vài chục tháng) nên tìm tuyến tính là đủ.
    const i = bs.findIndex((b) => t >= b.start && t < b.end);
    if (i < 0) continue;
    points[i].value += Number(o.total) || 0;
    points[i].count += 1;
  }
  return points;
}

export const sumSeries = (s: SeriesPoint[]) => s.reduce((a, p) => a + p.value, 0);

/** Đếm số bản ghi rơi vào từng ngày / tháng của khoảng [from, to] (theo một mốc thời gian ISO của mỗi bản ghi). */
export function countSeries(times: (string | null | undefined)[], from: string, to: string, granularity: Granularity): { key: string; count: number }[] {
  const bs = buckets(from, to, granularity);
  const points = bs.map((b) => ({ key: b.key, count: 0 }));
  if (!bs.length) return points;
  const lo = bs[0].start;
  const hi = bs[bs.length - 1].end;
  for (const s of times) {
    const t = Date.parse(String(s ?? ''));
    if (!Number.isFinite(t) || t < lo || t >= hi) continue;
    const i = bs.findIndex((b) => t >= b.start && t < b.end);
    if (i >= 0) points[i].count += 1;
  }
  return points;
}

/** Đếm theo giá trị (vd. trạng thái, nguồn), giữ đúng thứ tự `values`; giá trị trống / lạ tính vào `fallback`. */
export function countBy<T>(items: T[], pick: (item: T) => string | null | undefined, values: readonly string[], fallback: string): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(values.map((v) => [v, 0]));
  for (const it of items) {
    const v = pick(it);
    out[v && v in out ? v : fallback] += 1;
  }
  return out;
}
