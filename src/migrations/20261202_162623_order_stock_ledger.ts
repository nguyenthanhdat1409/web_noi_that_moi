import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN "stock_ledger" jsonb;`)

  // Điền sổ tồn kho cho đơn cũ: chỉ đơn WEBSITE chưa huỷ (trước đây chỉ đơn website mới trừ kho), và chỉ các dòng
  // mà sản phẩm / biến thể đang theo dõi tồn kho. Đơn tạo trong admin trước đây chưa từng trừ kho → sổ rỗng
  // → huỷ / xoá các đơn đó sẽ KHÔNG cộng kho ảo.
  await db.execute(sql`
  UPDATE "orders" o SET "stock_ledger" = sub.ledger
  FROM (
    SELECT g."_parent_id" AS order_id,
           jsonb_agg(jsonb_build_object('productId', g.product_id, 'variantCode', g.variant_code, 'qty', g.qty) ORDER BY g.product_id, g.variant_code) AS ledger
    FROM (
      SELECT i."_parent_id", i.product_id, NULLIF(TRIM(i.variant_code), '') AS variant_code, SUM(i.quantity)::int AS qty
      FROM "orders_items" i
      JOIN "orders" o2 ON o2.id = i."_parent_id" AND o2.source = 'website' AND o2.status <> 'cancelled'
      WHERE i.product_id IS NOT NULL AND i.quantity > 0
        AND (
          (NULLIF(TRIM(i.variant_code), '') IS NULL AND EXISTS (SELECT 1 FROM "products" p WHERE p.id = i.product_id AND p.stock IS NOT NULL))
          OR (NULLIF(TRIM(i.variant_code), '') IS NOT NULL AND EXISTS (SELECT 1 FROM "products_variants" v WHERE v."_parent_id" = i.product_id AND v.code = TRIM(i.variant_code) AND v.stock IS NOT NULL))
        )
      GROUP BY i."_parent_id", i.product_id, NULLIF(TRIM(i.variant_code), '')
    ) g
    GROUP BY g."_parent_id"
  ) sub
  WHERE o.id = sub.order_id;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP COLUMN "stock_ledger";`)
}
