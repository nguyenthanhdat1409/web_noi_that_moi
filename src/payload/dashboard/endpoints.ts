// GET /api/dashboard/stats   → số liệu Dashboard (JSON) theo bộ lọc thời gian.
// GET /api/dashboard/export  → cùng số liệu, xuất file Excel (.xlsx).
// GET /api/admin-notifications → chuông thông báo (xem ./notifications.ts).
import type { Endpoint, PayloadRequest, TypedUser } from 'payload';
import { fmtBucket, fmtRange, PRESET_LABELS } from '../../lib/dashboard/period';
import type { Comparison } from '../../lib/dashboard/metrics';
import { getDashboardStats, parseDashboardQuery, type DashboardStats } from './stats';
import { notificationsEndpoint } from './notifications';

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function queryOf(req: PayloadRequest) {
  const url = new URL(req.url ?? '', 'http://localhost');
  return parseDashboardQuery(url.searchParams);
}

type Loaded = { ok: true; stats: DashboardStats } | { ok: false; error: Response };

async function load(req: PayloadRequest): Promise<Loaded> {
  if (!req.user) return { ok: false, error: Response.json({ message: 'Bạn cần đăng nhập.' }, { status: 401 }) };
  try {
    const stats = await getDashboardStats(req.payload, req.user as TypedUser, queryOf(req));
    return { ok: true, stats };
  } catch (err) {
    req.payload.logger.error({ err, msg: 'Dashboard stats failed' });
    return { ok: false, error: Response.json({ message: 'Không tải được số liệu tổng quan.' }, { status: 500 }) };
  }
}

export const dashboardEndpoints: Endpoint[] = [
  notificationsEndpoint,
  {
    path: '/dashboard/stats',
    method: 'get',
    handler: async (req) => {
      const r = await load(req);
      if (!r.ok) return r.error;
      return Response.json(r.stats, { headers: { 'Cache-Control': 'no-store' } });
    },
  },
  {
    path: '/dashboard/export',
    method: 'get',
    handler: async (req) => {
      const r = await load(req);
      if (!r.ok) return r.error;
      const s = r.stats;
      // exceljs nặng: chỉ nạp khi xuất file, không nạp lúc khởi động mọi API admin.
      const ExcelJS = (await import('exceljs')).default;
      const wb = new ExcelJS.Workbook();
      wb.creator = "Linh's Furniture Admin";
      wb.created = new Date(s.generatedAt);

      const label = s.query.preset === 'custom' ? fmtRange(s.period.from, s.period.to) : `${PRESET_LABELS[s.query.preset]} (${fmtRange(s.period.from, s.period.to)})`;
      const summary = wb.addWorksheet('Tổng quan');
      summary.columns = [
        { header: 'Chỉ số', key: 'name', width: 42 },
        { header: 'Kỳ này', key: 'cur', width: 18 },
        { header: 'Kỳ trước', key: 'prev', width: 18 },
        { header: 'Chênh lệch', key: 'delta', width: 16 },
        { header: '% thay đổi', key: 'pct', width: 14 },
      ];
      const row = (name: string, c: Comparison, money = false) => {
        const added = summary.addRow({ name, cur: c.current, prev: c.previous, delta: c.delta, pct: c.pct === null ? '' : c.pct / 100 });
        const fmt = money ? '#,##0 "₫"' : '#,##0';
        [2, 3, 4].forEach((i) => (added.getCell(i).numFmt = fmt));
        added.getCell(5).numFmt = '0.0%';
      };
      row('Khách hàng mới', s.kpis.leads);
      row('Đơn chờ thanh toán phát sinh trong kỳ', s.kpis.pendingOrders.inPeriod);
      row('Lịch hẹn (không tính lịch đã huỷ)', s.kpis.appointments);
      row('Sản phẩm mới thêm', s.kpis.products.added);
      row(`Doanh thu đã thanh toán (${fmtRange(s.revenue.period.from, s.revenue.period.to)})`, s.revenue.total, true);
      row('Số đơn ghi nhận doanh thu', s.revenue.orders);
      summary.addRow({});
      summary.addRow({ name: 'Đơn chờ thanh toán hiện tại (tồn đọng)', cur: s.kpis.pendingOrders.backlog });
      summary.addRow({ name: 'Sản phẩm đang bán hiện tại', cur: s.kpis.products.published });
      summary.addRow({});
      summary.addRow({ name: `Kỳ này: ${label}` });
      summary.addRow({ name: `Kỳ trước: ${fmtRange(s.period.prev.from, s.period.prev.to)}` });
      summary.addRow({ name: `Xuất lúc: ${new Date(s.generatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}` });
      summary.getRow(1).font = { bold: true };

      const rev = wb.addWorksheet('Doanh thu');
      rev.columns = [
        { header: 'Mốc kỳ này', key: 'k', width: 16 },
        { header: 'Doanh thu kỳ này', key: 'v', width: 20 },
        { header: 'Số đơn', key: 'n', width: 10 },
        { header: 'Mốc kỳ trước', key: 'pk', width: 16 },
        { header: 'Doanh thu kỳ trước', key: 'pv', width: 20 },
        { header: 'Số đơn kỳ trước', key: 'pn', width: 16 },
      ];
      const g = s.revenue.period.granularity;
      const len = Math.max(s.revenue.current.length, s.revenue.previous.length);
      for (let i = 0; i < len; i++) {
        const c = s.revenue.current[i];
        const p = s.revenue.previous[i];
        const added = rev.addRow({
          k: c ? fmtBucket(c.key, g, true) : '',
          v: c?.value ?? null,
          n: c?.count ?? null,
          pk: p ? fmtBucket(p.key, g, true) : '',
          pv: p?.value ?? null,
          pn: p?.count ?? null,
        });
        added.getCell(2).numFmt = '#,##0 "₫"';
        added.getCell(5).numFmt = '#,##0 "₫"';
      }
      rev.getRow(1).font = { bold: true };

      const status = wb.addWorksheet('Khách theo trạng thái');
      status.columns = [
        { header: 'Trạng thái', key: 'label', width: 24 },
        { header: 'Số khách', key: 'count', width: 12 },
      ];
      s.leadStatus.forEach((l) => status.addRow({ label: l.label, count: l.count }));
      status.getRow(1).font = { bold: true };

      const buf = await wb.xlsx.writeBuffer();
      const file = `bao-cao-dashboard-${s.period.from}_${s.period.to}.xlsx`;
      return new Response(new Uint8Array(buf as ArrayBuffer), {
        headers: { 'Content-Type': XLSX, 'Content-Disposition': `attachment; filename="${file}"`, 'Cache-Control': 'no-store' },
      });
    },
  },
];
