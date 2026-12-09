import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Sửa nội dung (12/2026):
//   1. Địa chỉ showroom: một địa chỉ duy nhất "67 Xuân Thuỷ, Phường An Khánh, TP.HCM"
//      (bỏ địa chỉ ngắn cũ "Thảo Điền, Q.2"). Chỉ đổi khi admin chưa sửa (vẫn là giá trị cũ).
//   2. Bộ sưu tập thử "a" (slug "a"): chuyển về bản nháp → không hiện trên web.
//   3. Nội dung CMS (mọi bảng *_locales, kể cả bản nháp / lịch sử): thay các cụm địa chỉ cũ
//      ("67 Xuân Thủy, Thảo Điền, Quận 2", "showroom Thảo Điền", "Quận 2 | Showroom Thảo Điền"…) bằng địa chỉ mới.
//      Chỉ thay đúng cụm địa chỉ; vùng giao hàng "nội khu Quận 2, Thủ Đức" giữ nguyên.
//      Không xoá dữ liệu; admin có thể xoá hẳn trong CMS (Bộ sưu tập → "a" → Xoá).
const ADDRESS = '67 Xuân Thuỷ, Phường An Khánh, TP.HCM'
const OLD_ADDRESS = '67 Xuân Thủy, Phường An Khánh, TP.HCM'
const OLD_SHORT = '67 Xuân Thủy, Thảo Điền, Q.2'

const TEST_COLLECTION = sql`(SELECT c.id FROM product_collections c
  JOIN product_collections_locales l ON l._parent_id = c.id AND l._locale = 'vi'
  WHERE c.slug = 'a' AND l.title = 'a')`

// Thứ tự quan trọng: cụm dài trước, cụm ngắn sau.
const TEXT_REPLACEMENTS: [string, string][] = [
  ['67 Xuân Thủy, Thảo Điền, Quận 2 TP.HCM', ADDRESS],
  ['67 Xuân Thủy, Thảo Điền, Quận 2', ADDRESS],
  ['67 Xuân Thủy, Thảo Điền', ADDRESS],
  ['Nội thất gỗ Đông Dương Quận 2 | Showroom Thảo Điền', 'Nội thất gỗ Đông Dương | Showroom An Khánh, TP.HCM'],
  ['showroom Thảo Điền Quận 2', 'showroom An Khánh, TP.HCM'],
  ['Thảo Điền, Quận 2', 'Phường An Khánh, TP.HCM'],
  ["Linh's Furniture Quận 2", "Linh's Furniture"],
  ["Linh's Furniture Thảo Điền", "Linh's Furniture An Khánh"],
  ['showroom Thảo Điền', 'showroom An Khánh'],
  ['gỗ tự nhiên Thảo Điền', 'gỗ tự nhiên An Khánh'],
  ['nội thất Thảo Điền', 'nội thất An Khánh'],
  ['Bắt đầu ở Thảo Điền', 'Bắt đầu ở An Khánh'],
  ['. Thảo Điền, từ 2016.', '. An Khánh, TP.HCM, từ 2016.'],
  ['Xuân Thủy', 'Xuân Thuỷ'],
]

/** Thay chuỗi trong mọi cột text / varchar / jsonb của các bảng nội dung theo ngôn ngữ (*_locales). */
const replaceAddressText = () => {
  const pairs = TEXT_REPLACEMENTS.map(([a, b]) => `ARRAY[${lit(a)}, ${lit(b)}]`).join(', ')
  return sql.raw(`
DO $$
DECLARE
  col record;
  pair text[];
  pairs text[][] := ARRAY[${pairs}];
  expr text;
BEGIN
  FOR col IN
    SELECT c.table_name, c.column_name, c.data_type
    FROM information_schema.columns c
    WHERE c.table_schema = 'public' AND c.table_name LIKE '%\_locales'
      AND c.data_type IN ('text', 'character varying', 'jsonb')
  LOOP
    expr := CASE WHEN col.data_type = 'jsonb' THEN format('%I::text', col.column_name) ELSE format('%I', col.column_name) END;
    FOREACH pair SLICE 1 IN ARRAY pairs LOOP
      expr := format('replace(%s, %L, %L)', expr, pair[1], pair[2]);
    END LOOP;
    IF col.data_type = 'jsonb' THEN expr := expr || '::jsonb'; END IF;
    EXECUTE format('UPDATE %I SET %I = %s WHERE %I::text ~ %L', col.table_name, col.column_name, expr, col.column_name, 'Thảo Điền|Quận 2|Xuân Thủy');
  END LOOP;
END $$;`)
}
const lit = (v: string) => `'${v.replace(/'/g, "''")}'`

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`UPDATE site_settings_locales SET address = ${ADDRESS} WHERE _locale = 'vi' AND address = ${OLD_ADDRESS};`)
  await db.execute(sql`UPDATE site_settings_locales SET address_short = ${ADDRESS} WHERE _locale = 'vi' AND address_short = ${OLD_SHORT};`)
  await db.execute(sql`UPDATE _product_collections_v SET version__status = 'draft' WHERE latest = true AND parent_id IN ${TEST_COLLECTION};`)
  await db.execute(sql`UPDATE product_collections SET _status = 'draft' WHERE id IN ${TEST_COLLECTION};`)
  // Sau khi đã đặt địa chỉ (để không ghép nhầm vào địa chỉ ngắn cũ "…, Q.2").
  await db.execute(replaceAddressText())
}

// Bước 3 (thay chữ trong nội dung) không hoàn tác được tự động; down chỉ khôi phục địa chỉ + bộ sưu tập "a".
export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`UPDATE site_settings_locales SET address = ${OLD_ADDRESS} WHERE _locale = 'vi' AND address = ${ADDRESS};`)
  await db.execute(sql`UPDATE site_settings_locales SET address_short = ${OLD_SHORT} WHERE _locale = 'vi' AND address_short = ${ADDRESS};`)
  await db.execute(sql`UPDATE _product_collections_v SET version__status = 'published' WHERE latest = true AND parent_id IN ${TEST_COLLECTION};`)
  await db.execute(sql`UPDATE product_collections SET _status = 'published' WHERE id IN ${TEST_COLLECTION};`)
}
