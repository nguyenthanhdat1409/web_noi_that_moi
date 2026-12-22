// Đơn hàng ↔ tồn kho & trạng thái (chạy trong transaction của thao tác Payload → lỗi thì không lưu gì).
//
// - Kiểm tra chuyển trạng thái đơn / thanh toán hợp lệ (src/lib/orders/status.ts).
// - Giữ tồn kho theo sổ `stockLedger` của đơn (src/lib/orders/stock.ts):
//     tạo đơn trong admin → trừ kho; sửa số lượng / đổi sản phẩm → trừ hoặc hoàn phần chênh lệch;
//     huỷ đơn → hoàn toàn bộ; mở lại đơn đã huỷ → trừ lại (kiểm tra còn hàng); xoá đơn → hoàn phần đơn đang giữ.
// - Đơn từ website (giỏ hàng) đã trừ kho trong placeOrder và truyền sẵn sổ → hook không trừ lần hai.
import { APIError, type CollectionAfterDeleteHook, type CollectionBeforeChangeHook } from 'payload';
import { refresh } from '../plugins/publicCache';
import { isAdminUser } from '../access';
import { adjustStock, InsufficientStockError } from '../../lib/checkout/inventory';
import { validateOrderChange } from '../../lib/orders/status';
import { applyToLedger, desiredHold, parseLedger, stockChanges } from '../../lib/orders/stock';

async function stockErrorMessage(req: Parameters<CollectionBeforeChangeHook>[0]['req'], err: InsufficientStockError) {
  let name = `#${err.productId}`;
  try {
    const p = (await req.payload.findByID({ collection: 'products', id: err.productId, depth: 0, overrideAccess: true, req })) as unknown as { name?: string; code?: string };
    name = [p.name, err.variantCode || p.code].filter(Boolean).join(' – ') || name;
  } catch {
    /* sản phẩm đã bị xoá */
  }
  return `Không đủ tồn kho: ${name} chỉ còn ${err.available ?? 0}.`;
}

export const orderStatusAndStockBeforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req, context }) => {
  // 1) Trạng thái
  const msg = validateOrderChange(operation === 'create' ? undefined : originalDoc, data, isAdminUser(req));
  if (msg) throw new APIError(msg, 400, undefined, true);

  // 2) Tồn kho. Đơn website: placeOrder đã trừ kho và truyền sổ trong data.
  if (operation === 'create' && context?.checkout) return data;

  const ledger = parseLedger(operation === 'create' ? null : originalDoc?.stockLedger);
  const status = data.status ?? originalDoc?.status;
  const items = Array.isArray(data.items) ? data.items : originalDoc?.items;
  const changes = stockChanges(ledger, desiredHold(items, status));
  if (!changes.length) {
    data.stockLedger = ledger;
    return data;
  }
  try {
    const applied = await adjustStock(req.payload, req, changes);
    data.stockLedger = applyToLedger(ledger, applied);
    if (applied.length) refresh(req, 'products');
  } catch (err) {
    if (err instanceof InsufficientStockError) throw new APIError(await stockErrorMessage(req, err), 400, undefined, true);
    throw err;
  }
  return data;
};

/** Xoá đơn → hoàn lại phần hàng đơn đang giữ. */
export const orderStockAfterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  const ledger = parseLedger((doc as { stockLedger?: unknown }).stockLedger);
  if (!ledger.length) return doc;
  await adjustStock(req.payload, req, ledger.map((e) => ({ productId: e.productId, variantCode: e.variantCode, delta: -e.qty })));
  refresh(req, 'products');
  return doc;
};
