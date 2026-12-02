// Chỉ dùng ở server. Khoá dòng sản phẩm + trừ tồn kho bằng SQL nguyên tử, chạy TRONG transaction của Payload.
//
// Vì sao không dùng payload.update(): collection products có bản nháp/phiên bản (autosave). Cập nhật cả tài liệu
// sẽ tạo phiên bản mới và có thể đè bản nháp admin đang sửa. Ở đây chỉ đụng tới đúng cột `stock`:
//   - bảng chính (bản đã xuất bản) → giá trị dùng để bán;
//   - phiên bản "latest" (bản admin đang mở trong form) → trừ tương ứng để admin thấy số mới.
import { sql } from '@payloadcms/db-postgres';
import type { Payload, PayloadRequest } from 'payload';
import type { StockChange } from '../orders/stock';

type Executor = { execute: (query: ReturnType<typeof sql>) => Promise<{ rows: Record<string, unknown>[] }> };
type DrizzleAdapterLike = { drizzle: Executor; sessions?: Record<string | number, { db: Executor }> };

export class InsufficientStockError extends Error {
  constructor(public productId: number, public variantRowId?: string, public available?: number, public variantCode?: string | null) {
    super(`Không đủ tồn kho cho sản phẩm ${productId}${variantCode || variantRowId ? ` (biến thể ${variantCode || variantRowId})` : ''}`);
    this.name = 'InsufficientStockError';
  }
}

/** Kết nối DB của transaction hiện tại (req.transactionID) – bắt buộc phải có transaction. */
async function txDb(payload: Payload, req: PayloadRequest): Promise<Executor> {
  const adapter = payload.db as unknown as DrizzleAdapterLike;
  const id = req.transactionID ? await req.transactionID : undefined;
  const session = id !== undefined ? adapter.sessions?.[id] : undefined;
  if (!session) throw new Error('inventory: cần chạy trong transaction (initTransaction)');
  return session.db;
}

/**
 * Khoá các dòng sản phẩm (SELECT … FOR UPDATE, theo thứ tự id để tránh deadlock) cho tới khi transaction kết thúc.
 * Hai đơn cùng lúc mua cùng sản phẩm sẽ xếp hàng: đơn sau đọc tồn kho SAU khi đơn trước commit.
 */
export async function lockProducts(payload: Payload, req: PayloadRequest, ids: number[]) {
  if (!ids.length) return;
  const db = await txDb(payload, req);
  const sorted = [...new Set(ids)].sort((a, b) => a - b);
  await db.execute(sql`SELECT id FROM "products" WHERE id IN (${sql.join(sorted.map((id) => sql`${id}`), sql`, `)}) ORDER BY id FOR UPDATE`);
}

export type StockDeduction = { productId: number; variantRowId?: string; qty: number };

/**
 * Cập nhật cờ "còn hàng" (in_stock_any, dùng cho bộ lọc website) sau khi tồn kho đổi bằng SQL.
 * Cùng quy tắc với computeDerived (src/lib/catalog/derived.ts): có biến thể → còn ít nhất một biến thể bán được.
 */
async function refreshStockFlags(db: Executor, productIds: number[]) {
  const ids = [...new Set(productIds)];
  if (!ids.length) return;
  const list = sql.join(ids.map((id) => sql`${id}`), sql`, `);
  await db.execute(sql`
    UPDATE "products" p SET "in_stock_any" = CASE
      WHEN EXISTS (SELECT 1 FROM "products_variants" v WHERE v."_parent_id" = p."id")
        THEN EXISTS (SELECT 1 FROM "products_variants" v WHERE v."_parent_id" = p."id" AND v."in_stock" IS NOT FALSE AND (v."stock" IS NULL OR v."stock" > 0))
      ELSE (p."stock" IS NULL OR p."stock" > 0) END
    WHERE p."id" IN (${list})`);
}

/** Trừ tồn kho (chỉ với sản phẩm/biến thể có theo dõi số lượng). Không đủ hàng → ném InsufficientStockError. */
export async function deductStock(payload: Payload, req: PayloadRequest, items: StockDeduction[]) {
  const db = await txDb(payload, req);
  for (const { productId, variantRowId, qty } of items) {
    if (variantRowId) {
      const res = await db.execute(sql`
        UPDATE "products_variants" SET "stock" = "stock" - ${qty}
        WHERE "_parent_id" = ${productId} AND "id" = ${variantRowId} AND "stock" IS NOT NULL AND "stock" >= ${qty}
        RETURNING "stock"`);
      if (!res.rows.length) throw new InsufficientStockError(productId, variantRowId);
      await db.execute(sql`
        UPDATE "_products_v_version_variants" SET "stock" = GREATEST("stock" - ${qty}, 0)
        WHERE "_uuid" = ${variantRowId} AND "stock" IS NOT NULL
          AND "_parent_id" IN (SELECT "id" FROM "_products_v" WHERE "parent_id" = ${productId} AND "latest" = true)`);
    } else {
      const res = await db.execute(sql`
        UPDATE "products" SET "stock" = "stock" - ${qty}
        WHERE "id" = ${productId} AND "stock" IS NOT NULL AND "stock" >= ${qty}
        RETURNING "stock"`);
      if (!res.rows.length) throw new InsufficientStockError(productId);
      await db.execute(sql`
        UPDATE "_products_v" SET "version_stock" = GREATEST("version_stock" - ${qty}, 0)
        WHERE "parent_id" = ${productId} AND "latest" = true AND "version_stock" IS NOT NULL`);
    }
  }
  await refreshStockFlags(db, items.map((i) => i.productId));
}

/**
 * Trừ (delta > 0) hoặc hoàn (delta < 0) tồn kho theo mã biến thể, cho đơn hàng tạo/sửa/huỷ/xoá trong admin.
 * - Chỉ đụng tới sản phẩm/biến thể CÓ theo dõi số lượng (stock khác null).
 * - Trừ mà không đủ hàng → InsufficientStockError (transaction rollback, đơn không được lưu).
 * - Trả về các thay đổi đã thực sự áp dụng (để ghi sổ tồn kho của đơn). Hoàn kho luôn tính là đã áp dụng:
 *   sản phẩm đã tắt theo dõi / bị xoá thì không còn gì để hoàn, nhưng sổ của đơn vẫn phải được xoá dòng đó.
 */
export async function adjustStock(payload: Payload, req: PayloadRequest, changes: StockChange[]): Promise<StockChange[]> {
  if (!changes.length) return [];
  const db = await txDb(payload, req);
  await lockProducts(payload, req, changes.map((c) => c.productId));
  const applied: StockChange[] = [];
  for (const c of changes) {
    const qty = Math.abs(c.delta);
    const deduct = c.delta > 0;
    if (c.variantCode) {
      const found = await db.execute(sql`
        SELECT "id", "stock" FROM "products_variants" WHERE "_parent_id" = ${c.productId} AND "code" = ${c.variantCode} LIMIT 1`);
      const row = found.rows[0] as { id: string; stock: number | string | null } | undefined;
      if (!row || row.stock === null) {
        if (!deduct) applied.push(c);
        continue;
      }
      if (deduct && Number(row.stock) < qty) throw new InsufficientStockError(c.productId, row.id, Number(row.stock), c.variantCode);
      const sign = deduct ? -qty : qty;
      await db.execute(sql`UPDATE "products_variants" SET "stock" = "stock" + ${sign} WHERE "id" = ${row.id}`);
      await db.execute(sql`
        UPDATE "_products_v_version_variants" SET "stock" = GREATEST("stock" + ${sign}, 0)
        WHERE "_uuid" = ${row.id} AND "stock" IS NOT NULL
          AND "_parent_id" IN (SELECT "id" FROM "_products_v" WHERE "parent_id" = ${c.productId} AND "latest" = true)`);
      applied.push(c);
    } else {
      const found = await db.execute(sql`SELECT "stock" FROM "products" WHERE "id" = ${c.productId}`);
      const row = found.rows[0] as { stock: number | string | null } | undefined;
      if (!row || row.stock === null) {
        if (!deduct) applied.push(c);
        continue;
      }
      if (deduct && Number(row.stock) < qty) throw new InsufficientStockError(c.productId, undefined, Number(row.stock), null);
      const sign = deduct ? -qty : qty;
      await db.execute(sql`UPDATE "products" SET "stock" = "stock" + ${sign} WHERE "id" = ${c.productId}`);
      await db.execute(sql`
        UPDATE "_products_v" SET "version_stock" = GREATEST("version_stock" + ${sign}, 0)
        WHERE "parent_id" = ${c.productId} AND "latest" = true AND "version_stock" IS NOT NULL`);
      applied.push(c);
    }
  }
  await refreshStockFlags(db, changes.map((c) => c.productId));
  return applied;
}
