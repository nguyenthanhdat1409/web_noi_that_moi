// Sổ tồn kho của đơn hàng (thuần): đơn "giữ" bao nhiêu hàng và cần trừ / hoàn bao nhiêu khi đơn thay đổi.
//
// Mỗi đơn lưu `stockLedger` = số lượng ĐÃ THỰC SỰ trừ khỏi kho theo (sản phẩm, mã biến thể).
// Khi lưu đơn: mục tiêu = các dòng hàng (0 nếu đơn bị huỷ); chênh lệch mục tiêu – sổ = số cần trừ (+) / hoàn (−).
// Nhờ có sổ, đơn cũ chưa từng trừ kho sẽ không bị "hoàn" nhầm, và sản phẩm không theo dõi tồn kho được bỏ qua.

export type LedgerEntry = { productId: number; variantCode: string | null; qty: number };
export type StockChange = { productId: number; variantCode: string | null; delta: number };

type ItemLike = { product?: unknown; variantCode?: string | null; quantity?: unknown };

const relId = (v: unknown): number | null => {
  const id = v && typeof v === 'object' && 'id' in v ? (v as { id: unknown }).id : v;
  const n = Number(id);
  return Number.isInteger(n) && n > 0 ? n : null;
};
const keyOf = (productId: number, variantCode: string | null) => `${productId}|${variantCode ?? ''}`;
const code = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Số lượng đơn cần giữ theo (sản phẩm, biến thể). Đơn đã huỷ không giữ gì. */
export function desiredHold(items: ItemLike[] | null | undefined, status: string | null | undefined): Map<string, LedgerEntry> {
  const out = new Map<string, LedgerEntry>();
  if (status === 'cancelled') return out;
  for (const it of items ?? []) {
    const productId = relId(it.product);
    const qty = Math.floor(Number(it.quantity) || 0);
    if (!productId || qty <= 0) continue;
    const variantCode = code(it.variantCode);
    const k = keyOf(productId, variantCode);
    const cur = out.get(k);
    out.set(k, { productId, variantCode, qty: (cur?.qty ?? 0) + qty });
  }
  return out;
}

/** Đọc sổ từ DB (json) một cách an toàn. */
export function parseLedger(v: unknown): LedgerEntry[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((e) => ({ productId: relId((e as LedgerEntry)?.productId), variantCode: code((e as LedgerEntry)?.variantCode), qty: Math.floor(Number((e as LedgerEntry)?.qty) || 0) }))
    .filter((e): e is LedgerEntry => !!e.productId && e.qty > 0);
}

/** Thay đổi tồn kho cần áp dụng: delta > 0 = trừ kho thêm, delta < 0 = hoàn kho. Hoàn trước, trừ sau. */
export function stockChanges(ledger: LedgerEntry[], desired: Map<string, LedgerEntry>): StockChange[] {
  const held = new Map(ledger.map((e) => [keyOf(e.productId, e.variantCode), e]));
  const keys = new Set([...held.keys(), ...desired.keys()]);
  const changes: StockChange[] = [];
  for (const k of keys) {
    const a = held.get(k);
    const b = desired.get(k);
    const delta = (b?.qty ?? 0) - (a?.qty ?? 0);
    if (delta) changes.push({ productId: (a ?? b)!.productId, variantCode: (a ?? b)!.variantCode, delta });
  }
  return changes.sort((x, y) => Math.sign(x.delta) - Math.sign(y.delta) || x.productId - y.productId);
}

/**
 * Sổ mới sau khi áp dụng. `applied` chỉ gồm các thay đổi thật sự đụng vào kho (dòng có theo dõi tồn kho);
 * phần trừ cho hàng không theo dõi không ghi vào sổ → sau này huỷ đơn cũng không hoàn.
 */
export function applyToLedger(ledger: LedgerEntry[], applied: StockChange[]): LedgerEntry[] {
  const m = new Map(ledger.map((e) => [keyOf(e.productId, e.variantCode), { ...e }]));
  for (const c of applied) {
    const k = keyOf(c.productId, c.variantCode);
    const cur = m.get(k) ?? { productId: c.productId, variantCode: c.variantCode, qty: 0 };
    cur.qty += c.delta;
    if (cur.qty > 0) m.set(k, cur);
    else m.delete(k);
  }
  return [...m.values()].sort((a, b) => a.productId - b.productId || (a.variantCode ?? '').localeCompare(b.variantCode ?? ''));
}
