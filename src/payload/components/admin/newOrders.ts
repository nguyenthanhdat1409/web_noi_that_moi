// Logic thuần cho báo đơn mới trong Admin (không phụ thuộc React / trình duyệt → test được).

export type OrderLite = {
  id: number | string;
  orderNumber?: string | null;
  total?: number | null;
  source?: string | null;
  customer?: { name?: string | null } | null;
  updatedBy?: number | string | { id?: number | string } | null;
};

export type OrderAlert = {
  id: number;
  title: string;
  body: string;
  href: string;
};

const num = (v: unknown) => (typeof v === "number" ? v : Number(v));
const relId = (v: OrderLite["updatedBy"]) =>
  v && typeof v === "object" ? v.id : v;

/**
 * Từ các đơn có id > lastId, trả về id mới nhất đã thấy và danh sách cần báo.
 * Bỏ qua đơn do chính người đang xem vừa tạo trong admin (không tự báo cho mình).
 */
export function pickNewOrders(
  docs: OrderLite[],
  lastId: number,
  meId: number | string | null | undefined,
): { lastId: number; alerts: OrderAlert[] } {
  let max = lastId;
  const alerts: OrderAlert[] = [];
  const sorted = [...docs].sort((a, b) => num(a.id) - num(b.id));
  for (const d of sorted) {
    const id = num(d.id);
    if (!Number.isFinite(id) || id <= lastId) continue;
    max = Math.max(max, id);
    const mine =
      d.source === "admin" &&
      meId != null &&
      String(relId(d.updatedBy)) === String(meId);
    if (mine) continue;
    const money =
      typeof d.total === "number" && d.total > 0
        ? `${new Intl.NumberFormat("vi-VN").format(d.total)} ₫`
        : null;
    const from = d.source === "website" ? "từ website" : null;
    alerts.push({
      id,
      title: `Đơn hàng mới ${d.orderNumber || `#${id}`}`,
      body:
        [d.customer?.name, money, from].filter(Boolean).join(" · ") ||
        "Bấm để xem chi tiết",
      href: `/admin/collections/orders/${id}`,
    });
  }
  return { lastId: max, alerts };
}

/** Tiêu đề tab khi có đơn chưa xem: "(2) Đơn hàng mới · <tiêu đề gốc>". */
export function flashTitle(base: string, unseen: number) {
  const clean = base.replace(/^\(\d+\) Đơn hàng mới · /, "");
  return unseen > 0 ? `(${unseen}) Đơn hàng mới · ${clean}` : clean;
}
