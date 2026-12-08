import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_featured_products_source" AS ENUM('manual', 'new');
  CREATE TYPE "public"."enum__pages_v_blocks_featured_products_source" AS ENUM('manual', 'new');
  CREATE TYPE "public"."enum_homepage_blocks_featured_products_source" AS ENUM('manual', 'new');
  CREATE TYPE "public"."enum__homepage_v_blocks_featured_products_source" AS ENUM('manual', 'new');
  ALTER TABLE "pages_blocks_featured_products" ADD COLUMN "source" "enum_pages_blocks_featured_products_source" DEFAULT 'manual';
  ALTER TABLE "_pages_v_blocks_featured_products" ADD COLUMN "source" "enum__pages_v_blocks_featured_products_source" DEFAULT 'manual';
  ALTER TABLE "homepage_blocks_featured_products" ADD COLUMN "source" "enum_homepage_blocks_featured_products_source" DEFAULT 'manual';
  ALTER TABLE "_homepage_v_blocks_featured_products" ADD COLUMN "source" "enum__homepage_v_blocks_featured_products_source" DEFAULT 'manual';`)

  // ---- Dữ liệu trang chủ (bug sheet STT 2): bản đang dùng + bản nháp/phiên bản mới nhất ----
  // Thứ tự: Hero · Sản phẩm mới · Chọn theo phòng · Bộ sưu tập nổi bật + Phong cách (một dải) · Cảm hứng · Về Linh's.
  // Khối khác (banner, cta, richText…) giữ thứ tự tương đối, xếp sau.
  const parts = [homepageData('homepage_blocks', null), homepageData('_homepage_v_blocks', 'SELECT id FROM _homepage_v WHERE latest ORDER BY id DESC LIMIT 1')]
  await db.execute(sql.raw(parts.join('\n')))
}

const BLOCKS = ['hero', 'featured_products', 'spaces', 'featured_collections', 'styles', 'journal', 'brand_story', 'banner', 'cta', 'rich_text']

/** SQL cho một bộ bảng khối (bản chính hoặc bản phiên bản mới nhất – parentSql chọn _parent_id). */
function homepageData(prefix: string, parentSql: string | null): string {
  const where = parentSql ? `_parent_id = (${parentSql})` : 'TRUE'
  const union = BLOCKS.map((b, rank) => `SELECT '${b}'::text AS tbl, id, ${rank} AS rank, _order FROM ${prefix}_${b} WHERE ${where}`).join(' UNION ALL ')
  const tmp = `cr_home_${prefix.startsWith('_') ? 'v' : 'm'}`
  const fp = `(SELECT id FROM ${prefix}_featured_products WHERE ${where} ORDER BY _order LIMIT 1)`
  const sp = `(SELECT id FROM ${prefix}_spaces WHERE ${where} ORDER BY _order LIMIT 1)`
  const locales = (table: string, id: string, vi: Record<string, string>, en: Record<string, string>) => {
    const set = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${k} = '${v}'`).join(', ')
    const cols = Object.keys(en).join(', ')
    const vals = Object.values(en).map((v) => `'${v}'`).join(', ')
    return `
  UPDATE ${table}_locales SET ${set(vi)} WHERE _locale = 'vi' AND _parent_id = ${id};
  UPDATE ${table}_locales SET ${set(en)} WHERE _locale = 'en' AND _parent_id = ${id};
  INSERT INTO ${table}_locales (${cols}, _locale, _parent_id)
  SELECT ${vals}, 'en', x.id FROM (SELECT ${id} AS id) x
  WHERE x.id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM ${table}_locales l WHERE l._parent_id = x.id AND l._locale = 'en');`
  }
  return `
  CREATE TEMP TABLE ${tmp} AS SELECT tbl, id, row_number() OVER (ORDER BY rank, _order) AS ord FROM (${union}) u;
${BLOCKS.map((b) => `  UPDATE ${prefix}_${b} t SET _order = o.ord FROM ${tmp} o WHERE o.tbl = '${b}' AND o.id = t.id;`).join('\n')}
  DROP TABLE ${tmp};

  -- "Sản phẩm nổi bật" lặp lần 2 → "Sản phẩm mới" tự động (nhãn "Mới về").
  UPDATE ${prefix}_featured_products SET source = 'new', view_all_href = '/san-pham?avail=new' WHERE id = ${fp};
${locales(`${prefix}_featured_products`, fp, { heading: 'Sản phẩm mới', view_all_label: 'Xem tất cả hàng mới' }, { heading: 'New arrivals', view_all_label: 'View all new arrivals' })}

  -- "Khám phá không gian" → "Chọn theo phòng" (phòng lấy từ Menu "Theo phòng").
${locales(`${prefix}_spaces`, sp, { kicker: 'Theo phòng', heading: 'Chọn theo phòng' }, { kicker: 'Rooms', heading: 'Shop by room' })}`
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_featured_products" DROP COLUMN "source";
  ALTER TABLE "_pages_v_blocks_featured_products" DROP COLUMN "source";
  ALTER TABLE "homepage_blocks_featured_products" DROP COLUMN "source";
  ALTER TABLE "_homepage_v_blocks_featured_products" DROP COLUMN "source";
  DROP TYPE "public"."enum_pages_blocks_featured_products_source";
  DROP TYPE "public"."enum__pages_v_blocks_featured_products_source";
  DROP TYPE "public"."enum_homepage_blocks_featured_products_source";
  DROP TYPE "public"."enum__homepage_v_blocks_featured_products_source";`)
}
