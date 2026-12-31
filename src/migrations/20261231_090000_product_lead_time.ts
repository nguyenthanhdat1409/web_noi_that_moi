import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Thời gian đặt làm trên trang sản phẩm: gỗ sơn màu 4–6 tuần tuỳ mẫu; gỗ tự nhiên xác nhận khi nhận đơn.
// Chỉ đổi khi giá trị vẫn là chữ do seed tạo (admin chưa sửa) và chất liệu là gỗ. Sửa cả bản phiên bản vì form admin đọc từ đó.
// Bản tiếng Anh: nhận dòng theo nhãn tiếng Việt, vì seed cũ gắn nhầm nhãn "Warranty" cho dòng này → sửa lại thành "Lead time".
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
const PREFIXES: [old: string[], vi: string, en: string][] = [
  [['Có sẵn – giao 2–3 ngày; đặt làm thêm 25–30 ngày', 'Delivery in 2–3 days for in-stock items, 25–30 days for made-to-order items'], 'Có sẵn – giao 2–3 ngày; đặt làm thêm: ', 'In stock – delivered in 2–3 days; made to order: '],
  [['Hàng mới về – giao 3–5 ngày; đặt làm 25–30 ngày', 'Delivery in 3–5 days for in-stock items, 25–30 days for made-to-order items'], 'Hàng mới về – giao 3–5 ngày; đặt làm: ', 'New arrival – delivered in 3–5 days; made to order: '],
  [['30–40 ngày', '35–45 ngày', '30–35 ngày (sơn theo màu yêu cầu)', '30–35 days for a custom colour'], '', ''],
]
const TIMES = [
  { painted: true, vi: '4–6 tuần tuỳ theo mẫu', en: '4–6 weeks depending on the design' },
  { painted: false, vi: 'xác nhận khi nhận đơn, tuỳ chất liệu gỗ', en: 'confirmed when you order, depending on the wood' },
]
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE products_specs_locales l SET label = 'Lead time'
    FROM products_specs_locales v
    WHERE v._parent_id = l._parent_id AND v._locale = 'vi' AND v.label = 'Thời gian đặt làm' AND l._locale = 'en' AND l.label = 'Warranty'`)
  await db.execute(sql`
    UPDATE _products_v_version_specs_locales l SET label = 'Lead time'
    FROM _products_v_version_specs_locales v
    WHERE v._parent_id = l._parent_id AND v._locale = 'vi' AND v.label = 'Thời gian đặt làm' AND l._locale = 'en' AND l.label = 'Warranty'`)
  for (const [olds, viPrefix, enPrefix] of PREFIXES) {
    for (const old of olds) {
      for (const time of TIMES) {
        for (const [locale, value] of [['vi', upperFirst(viPrefix + time.vi)], ['en', upperFirst(enPrefix + time.en)]]) {
          await db.execute(sql`
            UPDATE products_specs_locales l SET value = ${value}
            FROM products_specs_locales v, products_specs s
            JOIN products_locales p ON p._parent_id = s._parent_id AND p._locale = 'vi'
            WHERE l._parent_id = s.id AND v._parent_id = s.id AND v._locale = 'vi' AND v.label = 'Thời gian đặt làm' AND l._locale = ${locale}::"_locales" AND l.value = ${old}
              AND p.material ILIKE '%gỗ%' AND (p.material ILIKE '%sơn màu%') = ${time.painted}::boolean`)
          await db.execute(sql`
            UPDATE _products_v_version_specs_locales l SET value = ${value}
            FROM _products_v_version_specs_locales v, _products_v_version_specs s
            JOIN _products_v_locales p ON p._parent_id = s._parent_id AND p._locale = 'vi'
            WHERE l._parent_id = s.id AND v._parent_id = s.id AND v._locale = 'vi' AND v.label = 'Thời gian đặt làm' AND l._locale = ${locale}::"_locales" AND l.value = ${old}
              AND p.version_material ILIKE '%gỗ%' AND (p.version_material ILIKE '%sơn màu%') = ${time.painted}::boolean`)
        }
      }
    }
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.warn('20261231_090000_product_lead_time: down() is a no-op')
}
