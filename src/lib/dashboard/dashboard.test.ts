import { describe, expect, it } from 'vitest';
import { buckets, fmtRange, resolveChartPeriod, resolvePeriod, vnYmd } from './period';
import { compare, countBy, countSeries, fmtPct, revenueSeries } from './metrics';

// 01/12/2026 01:30 giờ VN = 30/11/2026 18:30 UTC → "hôm nay" phải là 01/12 chứ không phải 30/11.
const NOW = new Date('2026-11-30T18:30:00Z');

describe('resolvePeriod (giờ Asia/Ho_Chi_Minh)', () => {
  it('lấy ngày theo giờ VN, không theo UTC', () => {
    expect(vnYmd(NOW)).toBe('2026-12-01');
  });

  it('hôm nay ↔ hôm qua, mốc 00:00 +07:00', () => {
    const p = resolvePeriod('today', { now: NOW });
    expect([p.from, p.to, p.prev.from, p.prev.to]).toEqual(['2026-12-01', '2026-12-01', '2026-11-30', '2026-11-30']);
    expect(p.start).toBe('2026-11-30T17:00:00.000Z');
    expect(p.end).toBe('2026-12-01T17:00:00.000Z');
    expect(p.prev.end).toBe(p.start);
  });

  it('hôm qua ↔ hôm kia', () => {
    const p = resolvePeriod('yesterday', { now: NOW });
    expect([p.from, p.prev.from]).toEqual(['2026-11-30', '2026-11-29']);
  });

  it('7 / 30 ngày gần nhất ↔ khoảng liền trước cùng độ dài', () => {
    const p7 = resolvePeriod('last7', { now: NOW });
    expect([p7.from, p7.to, p7.prev.from, p7.prev.to, p7.days]).toEqual(['2026-11-25', '2026-12-01', '2026-11-18', '2026-11-24', 7]);
    const p30 = resolvePeriod('last30', { now: NOW });
    expect([p30.from, p30.prev.from, p30.prev.to]).toEqual(['2026-11-02', '2026-10-03', '2026-11-01']);
  });

  it('tháng này ↔ cùng kỳ tháng trước, không vượt cuối tháng', () => {
    const p = resolvePeriod('thisMonth', { now: new Date('2026-03-31T05:00:00Z') });
    expect([p.from, p.to, p.prev.from, p.prev.to]).toEqual(['2026-03-01', '2026-03-31', '2026-02-01', '2026-02-28']);
  });

  it('tháng trước ↔ tháng liền trước đó (trọn tháng)', () => {
    const p = resolvePeriod('lastMonth', { now: NOW });
    expect([p.from, p.to, p.prev.from, p.prev.to]).toEqual(['2026-11-01', '2026-11-30', '2026-10-01', '2026-10-31']);
    const jan = resolvePeriod('lastMonth', { now: new Date('2026-01-15T00:00:00Z') });
    expect([jan.from, jan.to, jan.prev.from, jan.prev.to]).toEqual(['2025-12-01', '2025-12-31', '2025-11-01', '2025-11-30']);
  });

  it('tùy chỉnh ↔ khoảng liền trước cùng số ngày; tự đảo nếu nhập ngược; ngày sai → 30 ngày', () => {
    const p = resolvePeriod('custom', { now: NOW, from: '2026-11-10', to: '2026-11-19' });
    expect([p.days, p.prev.from, p.prev.to]).toEqual([10, '2026-10-31', '2026-11-09']);
    const r = resolvePeriod('custom', { now: NOW, from: '2026-11-19', to: '2026-11-10' });
    expect([r.from, r.to]).toEqual(['2026-11-10', '2026-11-19']);
    expect(resolvePeriod('custom', { now: NOW, from: 'abc', to: null }).preset).toBe('last30');
  });

  it('khoảng dài vẽ theo tháng, 12 tháng gồm 12 mốc', () => {
    const p = resolvePeriod('custom', { now: NOW, from: '2026-01-01', to: '2026-12-01' });
    expect(p.granularity).toBe('month');
    const y = resolveChartPeriod('12m', p, NOW);
    expect(buckets(y.from, y.to, 'month')).toHaveLength(12);
    expect(buckets(y.prev.from, y.prev.to, 'month')).toHaveLength(12);
    expect([y.from, y.prev.from, y.prev.to]).toEqual(['2026-01-01', '2025-01-01', '2025-12-31']);
  });

  it('định dạng khoảng ngày', () => {
    expect(fmtRange('2026-11-25', '2026-12-01')).toBe('25/11 – 01/12/2026');
    expect(fmtRange('2026-12-01', '2026-12-01')).toBe('01/12/2026');
  });
});

describe('compare: chiều tốt/xấu và chia cho 0', () => {
  it('tăng là tốt', () => {
    expect(compare(12, 10, 'up-good')).toMatchObject({ delta: 2, pct: 20, direction: 'up', tone: 'positive' });
  });
  it('đơn chờ thanh toán tăng là tiêu cực', () => {
    expect(compare(5, 2, 'up-bad').tone).toBe('negative');
    expect(compare(1, 2, 'up-bad').tone).toBe('positive');
  });
  it('kỳ trước = 0 không chia, không thay đổi là trung tính', () => {
    expect(compare(3, 0).pct).toBeNull();
    expect(compare(0, 0)).toMatchObject({ pct: null, tone: 'neutral', direction: 'flat' });
    expect(compare(Number.NaN, 4).current).toBe(0);
  });
  it('fmtPct', () => {
    expect(fmtPct(20)).toBe('+20%');
    expect(fmtPct(-3.25)).toBe('−3,3%');
    expect(fmtPct(0)).toBe('0%');
    expect(fmtPct(null)).toBeNull();
  });
});

describe('revenueSeries', () => {
  it('gom theo ngày giờ VN, dùng paymentConfirmedAt rồi mới tới createdAt', () => {
    const s = revenueSeries(
      [
        { total: 100, paymentConfirmedAt: '2026-11-30T17:30:00Z' }, // 01/12 00:30 VN
        { total: 50, paymentConfirmedAt: '2026-11-30T16:59:00Z' }, // 30/11 23:59 VN
        { total: 70, paymentConfirmedAt: null, createdAt: '2026-11-30T03:00:00Z' }, // 30/11
        { total: 999, paymentConfirmedAt: '2026-12-05T00:00:00Z' }, // ngoài khoảng
      ],
      '2026-11-30',
      '2026-12-01',
      'day',
    );
    expect(s).toEqual([
      { key: '2026-11-30', value: 120, count: 2 },
      { key: '2026-12-01', value: 100, count: 1 },
    ]);
  });
  it('không có đơn → toàn 0, không lỗi', () => {
    expect(revenueSeries([], '2026-01-01', '2026-03-31', 'month').map((p) => p.value)).toEqual([0, 0, 0]);
  });
});

describe('countSeries / countBy', () => {
  it('đếm theo ngày giờ VN, bỏ mốc ngoài khoảng', () => {
    const s = countSeries(['2026-11-30T17:30:00Z', '2026-11-30T16:59:00Z', '2026-12-01T10:00:00Z', null, 'x'], '2026-11-30', '2026-12-01', 'day');
    // 30/11 16:59 UTC = 30/11 23:59 VN; 30/11 17:30 UTC = 01/12 00:30 VN.
    expect(s).toEqual([
      { key: '2026-11-30', count: 1 },
      { key: '2026-12-01', count: 2 },
    ]);
  });

  it('đếm theo giá trị, giá trị trống / lạ vào nhóm dự phòng', () => {
    const r = countBy([{ s: 'zalo' }, { s: 'zalo' }, { s: null }, { s: 'tiktok' }], (x) => x.s, ['website', 'zalo', 'other'], 'other');
    expect(r).toEqual({ website: 0, zalo: 2, other: 2 });
  });
});
