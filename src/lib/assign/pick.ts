// Chọn Sale phụ trách cho yêu cầu từ website (thuần, có test).
//
// Thứ tự ưu tiên:
//   1) Người đang phụ trách chính khách này (cùng lead, hoặc cùng SĐT ở lead/đơn/lịch hẹn trước đó) – nếu vẫn là nhân viên;
//   2) Sale đang có ít việc mở nhất (lead chưa chốt, đơn chưa xong, lịch hẹn sắp tới); bằng nhau → người được giao lâu nhất trước;
//   3) Chưa có tài khoản Sale nào → để trống (Admin thấy tất cả và tự giao).

export type StaffLoad = { id: number | string; open: number; lastAssignedAt?: string | null };

export function pickAssignee(opts: { previous?: (number | string | null | undefined)[]; staffIds: (number | string)[]; sales: StaffLoad[] }): number | string | null {
  const staff = new Set(opts.staffIds.map(String));
  for (const p of opts.previous ?? []) if (p !== null && p !== undefined && staff.has(String(p))) return p;
  if (!opts.sales.length) return null;
  const sorted = [...opts.sales].sort(
    (a, b) => a.open - b.open || (a.lastAssignedAt ?? '').localeCompare(b.lastAssignedAt ?? '') || String(a.id).localeCompare(String(b.id), undefined, { numeric: true }),
  );
  return sorted[0].id;
}
