import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Dữ liệu danh mục (bug sheet STT 142, 145, 150). Tra theo slug, chạy lại không nhân đôi.
 *   - Bàn thờ và Tủ thờ gom thành "Bàn thờ" trong nhóm Bàn. Nhóm "Bàn thờ" cũ giữ lại nhưng trống và ẩn (admin tự xoá nếu muốn).
 *   - "Sofa & ghế" tách thành "Sofa" và "Ghế" (nhóm cũ giữ lại nhưng ẩn).
 *   - "Tủ & kệ" tách thành "Tủ", "Kệ" và "Tủ sơn màu"; sản phẩm gắn thẳng nhóm cũ xếp theo tên (có "sơn" → Tủ sơn màu).
 *   - "Giường & tủ đầu giường" → "Giường"; Tủ đầu giường sang nhóm "Tủ".
 *   - "Tủ chén" → "Tủ hộc kéo"; "Đèn & trang trí" → "Decor" + 4 danh mục mới.
 */
export const categoryData = sql`
  CREATE TEMP TABLE s142 (slug varchar PRIMARY KEY, parent varchar, ord int, vi varchar, en varchar);
  INSERT INTO s142 VALUES
    ('sofa', NULL, 0, 'Sofa', 'Sofas'),
    ('sofa-2-3-cho', 'sofa', 0, 'Sofa 2–3 chỗ', '2–3 seater sofas'),
    ('sofa-goc-chu-l', 'sofa', 1, 'Sofa góc chữ L', 'L-shaped sofas'),
    ('sofa-go-daybed', 'sofa', 2, 'Sofa gỗ – daybed', 'Wooden sofas & daybeds'),
    ('ghe', NULL, 1, 'Ghế', 'Chairs'),
    ('ghe-don', 'ghe', 0, 'Ghế đơn', 'Armchairs'),
    ('ghe-an', 'ghe', 1, 'Ghế ăn', 'Dining chairs'),
    ('don-ghe-bang', 'ghe', 2, 'Đôn – ghế băng', 'Stools & benches'),
    ('ghe-bar', 'ghe', 3, 'Ghế bar', 'Bar stools'),
    ('ban', NULL, 2, 'Bàn', 'Tables'),
    ('giuong', NULL, 3, 'Giường', 'Beds'),
    ('giuong-go', 'giuong', 0, 'Giường gỗ', 'Wooden beds'),
    ('giuong-boc-vai', 'giuong', 1, 'Giường bọc vải', 'Upholstered beds'),
    ('tu', NULL, 4, 'Tủ', 'Cabinets'),
    ('ke', NULL, 5, 'Kệ', 'Shelving'),
    ('ke-tivi', 'ke', 0, 'Kệ tivi', 'TV consoles'),
    ('ke-sach-tu-sach', 'ke', 1, 'Kệ sách – tủ sách', 'Bookcases'),
    ('tu-son-mau', NULL, 6, 'Tủ sơn màu', 'Painted cabinets'),
    ('ban-tho-dung', 'ban', 5, 'Bàn thờ', 'Altars'),
    ('tu-chen', 'tu', 0, 'Tủ hộc kéo', 'Drawer cabinets'),
    ('tu-tho', 'tu', 2, 'Tủ thờ', 'Altar cabinets'),
    ('tu-dau-giuong-tu-hoc-keo', 'tu', 1, 'Tủ đầu giường', 'Bedside tables'),
    ('den-trang-tri', NULL, 7, 'Decor', 'Decor'),
    ('tranh', 'den-trang-tri', 0, 'Tranh treo tường', 'Wall art'),
    ('den', 'den-trang-tri', 1, 'Đèn trang trí', 'Decorative lamps'),
    ('tuong-go', 'den-trang-tri', 2, 'Tượng Phật gỗ', 'Wooden Buddha statues'),
    ('guong', 'den-trang-tri', 3, 'Gương trang trí', 'Decorative mirrors'),
    ('do-thuy-tinh', 'den-trang-tri', 4, 'Đồ thủy tinh', 'Glassware'),
    ('gom-su', 'den-trang-tri', 5, 'Gốm sứ', 'Ceramics'),
    ('den-gom', 'den-trang-tri', 6, 'Đèn gốm', 'Ceramic lamps'),
    ('tuong-da-san-vuon', 'den-trang-tri', 7, 'Tượng đá để sân vườn', 'Stone garden statues'),
    ('outdoor', 'den-trang-tri', 8, 'Outdoor', 'Outdoor');

  INSERT INTO categories (slug, "order", show_in_mega_menu)
  SELECT m.slug, m.ord, true FROM s142 m WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = m.slug);
  UPDATE categories c SET parent_id = p.id, "order" = m.ord, updated_at = now()
  FROM s142 m LEFT JOIN categories p ON p.slug = m.parent WHERE c.slug = m.slug;
  UPDATE categories_locales l SET title = CASE l._locale WHEN 'en' THEN m.en ELSE m.vi END
  FROM s142 m JOIN categories c ON c.slug = m.slug WHERE l._parent_id = c.id;
  INSERT INTO categories_locales (title, _locale, _parent_id)
  SELECT CASE loc WHEN 'en' THEN m.en ELSE m.vi END, loc::"_locales", c.id
  FROM s142 m JOIN categories c ON c.slug = m.slug CROSS JOIN (VALUES ('vi'), ('en')) v(loc)
  WHERE NOT EXISTS (SELECT 1 FROM categories_locales l WHERE l._parent_id = c.id AND l._locale = loc::"_locales");
  DROP TABLE s142;

  -- Sản phẩm gắn thẳng nhóm "Bàn thờ": đã có mục con thì bỏ liên kết nhóm, chưa có thì chuyển sang "Bàn thờ đứng".
  UPDATE products p SET primary_category_id = COALESCE(
    (SELECT r.categories_id FROM products_rels r JOIN categories c ON c.id = r.categories_id
     WHERE r.parent_id = p.id AND r.path = 'categories' AND c.slug IN ('ban-tho-dung', 'tu-tho') ORDER BY r."order" LIMIT 1), n.id)
  FROM categories o, categories n WHERE p.primary_category_id = o.id AND o.slug = 'ban-tho' AND n.slug = 'ban-tho-dung';
  UPDATE _products_v p SET version_primary_category_id = COALESCE(
    (SELECT r.categories_id FROM _products_v_rels r JOIN categories c ON c.id = r.categories_id
     WHERE r.parent_id = p.id AND r.path = 'version.categories' AND c.slug IN ('ban-tho-dung', 'tu-tho') ORDER BY r."order" LIMIT 1), n.id)
  FROM categories o, categories n WHERE p.version_primary_category_id = o.id AND o.slug = 'ban-tho' AND n.slug = 'ban-tho-dung';

  DELETE FROM products_rels r USING categories o
  WHERE r.categories_id = o.id AND o.slug = 'ban-tho' AND r.path = 'categories' AND EXISTS (
    SELECT 1 FROM products_rels x JOIN categories c ON c.id = x.categories_id
    WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug IN ('ban-tho-dung', 'tu-tho'));
  UPDATE products_rels r SET categories_id = n.id FROM categories o, categories n
  WHERE r.categories_id = o.id AND o.slug = 'ban-tho' AND n.slug = 'ban-tho-dung' AND r.path = 'categories';

  DELETE FROM _products_v_rels r USING categories o
  WHERE r.categories_id = o.id AND o.slug = 'ban-tho' AND r.path = 'version.categories' AND EXISTS (
    SELECT 1 FROM _products_v_rels x JOIN categories c ON c.id = x.categories_id
    WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug IN ('ban-tho-dung', 'tu-tho'));
  UPDATE _products_v_rels r SET categories_id = n.id FROM categories o, categories n
  WHERE r.categories_id = o.id AND o.slug = 'ban-tho' AND n.slug = 'ban-tho-dung' AND r.path = 'version.categories';


  -- Sản phẩm gắn thẳng nhóm "Sofa & ghế" và đã có mục con: bỏ liên kết nhóm cũ. Chưa có mục con thì giữ để admin tự chọn.
  UPDATE products p SET primary_category_id = (
    SELECT r.categories_id FROM products_rels r JOIN categories c ON c.id = r.categories_id JOIN categories g ON g.id = c.parent_id
    WHERE r.parent_id = p.id AND r.path = 'categories' AND g.slug IN ('sofa', 'ghe') ORDER BY r."order" LIMIT 1)
  FROM categories o WHERE p.primary_category_id = o.id AND o.slug = 'sofa-ghe' AND EXISTS (
    SELECT 1 FROM products_rels r JOIN categories c ON c.id = r.categories_id JOIN categories g ON g.id = c.parent_id
    WHERE r.parent_id = p.id AND r.path = 'categories' AND g.slug IN ('sofa', 'ghe'));
  UPDATE _products_v p SET version_primary_category_id = (
    SELECT r.categories_id FROM _products_v_rels r JOIN categories c ON c.id = r.categories_id JOIN categories g ON g.id = c.parent_id
    WHERE r.parent_id = p.id AND r.path = 'version.categories' AND g.slug IN ('sofa', 'ghe') ORDER BY r."order" LIMIT 1)
  FROM categories o WHERE p.version_primary_category_id = o.id AND o.slug = 'sofa-ghe' AND EXISTS (
    SELECT 1 FROM _products_v_rels r JOIN categories c ON c.id = r.categories_id JOIN categories g ON g.id = c.parent_id
    WHERE r.parent_id = p.id AND r.path = 'version.categories' AND g.slug IN ('sofa', 'ghe'));
  DELETE FROM products_rels r USING categories o
  WHERE r.categories_id = o.id AND o.slug = 'sofa-ghe' AND r.path = 'categories' AND EXISTS (
    SELECT 1 FROM products_rels x JOIN categories c ON c.id = x.categories_id JOIN categories g ON g.id = c.parent_id
    WHERE x.parent_id = r.parent_id AND x.path = r.path AND g.slug IN ('sofa', 'ghe'));
  DELETE FROM _products_v_rels r USING categories o
  WHERE r.categories_id = o.id AND o.slug = 'sofa-ghe' AND r.path = 'version.categories' AND EXISTS (
    SELECT 1 FROM _products_v_rels x JOIN categories c ON c.id = x.categories_id JOIN categories g ON g.id = c.parent_id
    WHERE x.parent_id = r.parent_id AND x.path = r.path AND g.slug IN ('sofa', 'ghe'));

  -- Sản phẩm gắn thẳng nhóm "Tủ & kệ".
  -- products_rels
  UPDATE products_rels r SET categories_id = n.id FROM categories o, categories n, products_locales l
  WHERE r.categories_id = o.id AND o.slug = 'tu-ke' AND r.path = 'categories' AND l._parent_id = r.parent_id AND l._locale = 'vi'
    AND n.slug = CASE WHEN l.name ILIKE '%sơn%' THEN 'tu-son-mau' WHEN l.name ILIKE 'kệ%' THEN 'ke' ELSE 'tu' END
    AND NOT EXISTS (SELECT 1 FROM products_rels x JOIN categories c ON c.id = x.categories_id JOIN categories g ON g.id = c.parent_id
      WHERE x.parent_id = r.parent_id AND x.path = r.path AND g.slug IN ('tu', 'ke'));
  DELETE FROM products_rels r USING categories o WHERE r.categories_id = o.id AND o.slug = 'tu-ke' AND r.path = 'categories'
    AND EXISTS (SELECT 1 FROM products_rels x JOIN categories c ON c.id = x.categories_id JOIN categories g ON g.id = c.parent_id
      WHERE x.parent_id = r.parent_id AND x.path = r.path AND g.slug IN ('tu', 'ke'));

  -- _products_v_rels
  UPDATE _products_v_rels r SET categories_id = n.id FROM categories o, categories n, _products_v_locales l
  WHERE r.categories_id = o.id AND o.slug = 'tu-ke' AND r.path = 'version.categories' AND l._parent_id = r.parent_id AND l._locale = 'vi'
    AND n.slug = CASE WHEN l.version_name ILIKE '%sơn%' THEN 'tu-son-mau' WHEN l.version_name ILIKE 'kệ%' THEN 'ke' ELSE 'tu' END
    AND NOT EXISTS (SELECT 1 FROM _products_v_rels x JOIN categories c ON c.id = x.categories_id JOIN categories g ON g.id = c.parent_id
      WHERE x.parent_id = r.parent_id AND x.path = r.path AND g.slug IN ('tu', 'ke'));
  DELETE FROM _products_v_rels r USING categories o WHERE r.categories_id = o.id AND o.slug = 'tu-ke' AND r.path = 'version.categories'
    AND EXISTS (SELECT 1 FROM _products_v_rels x JOIN categories c ON c.id = x.categories_id JOIN categories g ON g.id = c.parent_id
      WHERE x.parent_id = r.parent_id AND x.path = r.path AND g.slug IN ('tu', 'ke'));
  UPDATE products p SET primary_category_id = (
    SELECT r.categories_id FROM products_rels r JOIN categories c ON c.id = r.categories_id LEFT JOIN categories g ON g.id = c.parent_id
    WHERE r.parent_id = p.id AND r.path = 'categories' AND (c.slug IN ('tu', 'ke', 'tu-son-mau') OR g.slug IN ('tu', 'ke')) ORDER BY r."order" LIMIT 1)
  FROM categories o WHERE p.primary_category_id = o.id AND o.slug = 'tu-ke';
  UPDATE _products_v p SET version_primary_category_id = (
    SELECT r.categories_id FROM _products_v_rels r JOIN categories c ON c.id = r.categories_id LEFT JOIN categories g ON g.id = c.parent_id
    WHERE r.parent_id = p.id AND r.path = 'version.categories' AND (c.slug IN ('tu', 'ke', 'tu-son-mau') OR g.slug IN ('tu', 'ke')) ORDER BY r."order" LIMIT 1)
  FROM categories o WHERE p.version_primary_category_id = o.id AND o.slug = 'tu-ke';

  -- Sản phẩm gắn thẳng nhóm "Giường & tủ đầu giường".
  DELETE FROM products_rels r USING categories o
  WHERE r.categories_id = o.id AND o.slug = 'giuong-tu-dau-giuong' AND r.path = 'categories' AND EXISTS (
    SELECT 1 FROM products_rels x JOIN categories c ON c.id = x.categories_id
    WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug IN ('giuong-go', 'giuong-boc-vai', 'tu-dau-giuong-tu-hoc-keo'));
  UPDATE products_rels r SET categories_id = n.id FROM categories o, categories n
  WHERE r.categories_id = o.id AND o.slug = 'giuong-tu-dau-giuong' AND n.slug = 'giuong' AND r.path = 'categories';
  DELETE FROM _products_v_rels r USING categories o
  WHERE r.categories_id = o.id AND o.slug = 'giuong-tu-dau-giuong' AND r.path = 'version.categories' AND EXISTS (
    SELECT 1 FROM _products_v_rels x JOIN categories c ON c.id = x.categories_id
    WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug IN ('giuong-go', 'giuong-boc-vai', 'tu-dau-giuong-tu-hoc-keo'));
  UPDATE _products_v_rels r SET categories_id = n.id FROM categories o, categories n
  WHERE r.categories_id = o.id AND o.slug = 'giuong-tu-dau-giuong' AND n.slug = 'giuong' AND r.path = 'version.categories';
  UPDATE products p SET primary_category_id = (
    SELECT r.categories_id FROM products_rels r JOIN categories c ON c.id = r.categories_id
    WHERE r.parent_id = p.id AND r.path = 'categories' AND c.slug IN ('giuong', 'giuong-go', 'giuong-boc-vai', 'tu-dau-giuong-tu-hoc-keo') ORDER BY r."order" LIMIT 1)
  FROM categories o WHERE p.primary_category_id = o.id AND o.slug = 'giuong-tu-dau-giuong';
  UPDATE _products_v p SET version_primary_category_id = (
    SELECT r.categories_id FROM _products_v_rels r JOIN categories c ON c.id = r.categories_id
    WHERE r.parent_id = p.id AND r.path = 'version.categories' AND c.slug IN ('giuong', 'giuong-go', 'giuong-boc-vai', 'tu-dau-giuong-tu-hoc-keo') ORDER BY r."order" LIMIT 1)
  FROM categories o WHERE p.version_primary_category_id = o.id AND o.slug = 'giuong-tu-dau-giuong';

  -- Góp ý cửa hàng: tủ thờ gom vào Bàn thờ; đôn quầy bar có mục riêng; tủ không phải tủ đầu giường → Tủ hộc kéo.
  UPDATE products p SET primary_category_id = n.id FROM categories o, categories n WHERE p.primary_category_id = o.id AND o.slug = 'tu-tho' AND n.slug = 'ban-tho-dung';
  UPDATE _products_v p SET version_primary_category_id = n.id FROM categories o, categories n WHERE p.version_primary_category_id = o.id AND o.slug = 'tu-tho' AND n.slug = 'ban-tho-dung';
  DELETE FROM products_rels r USING categories o
  WHERE r.categories_id = o.id AND o.slug = 'tu-tho' AND r.path = 'categories'
    AND EXISTS (SELECT 1 FROM products_rels x JOIN categories c ON c.id = x.categories_id WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug = 'ban-tho-dung');
  UPDATE products_rels r SET categories_id = n.id FROM categories o, categories n
  WHERE r.categories_id = o.id AND o.slug = 'tu-tho' AND n.slug = 'ban-tho-dung' AND r.path = 'categories';
  DELETE FROM _products_v_rels r USING categories o
  WHERE r.categories_id = o.id AND o.slug = 'tu-tho' AND r.path = 'version.categories'
    AND EXISTS (SELECT 1 FROM _products_v_rels x JOIN categories c ON c.id = x.categories_id WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug = 'ban-tho-dung');
  UPDATE _products_v_rels r SET categories_id = n.id FROM categories o, categories n
  WHERE r.categories_id = o.id AND o.slug = 'tu-tho' AND n.slug = 'ban-tho-dung' AND r.path = 'version.categories';
  UPDATE products p SET primary_category_id = n.id FROM categories o, categories n, products_locales l WHERE p.primary_category_id = o.id AND o.slug = 'don-ghe-bang' AND n.slug = 'ghe-bar' AND l._parent_id = p.id AND l._locale = 'vi' AND l.name ILIKE '%quầy bar%';
  UPDATE _products_v p SET version_primary_category_id = n.id FROM categories o, categories n, _products_v_locales l WHERE p.version_primary_category_id = o.id AND o.slug = 'don-ghe-bang' AND n.slug = 'ghe-bar' AND l._parent_id = p.id AND l._locale = 'vi' AND l.version_name ILIKE '%quầy bar%';
  DELETE FROM products_rels r USING categories o, products_locales l
  WHERE r.categories_id = o.id AND o.slug = 'don-ghe-bang' AND r.path = 'categories' AND l._parent_id = r.parent_id AND l._locale = 'vi' AND l.name ILIKE '%quầy bar%'
    AND EXISTS (SELECT 1 FROM products_rels x JOIN categories c ON c.id = x.categories_id WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug = 'ghe-bar');
  UPDATE products_rels r SET categories_id = n.id FROM categories o, categories n, products_locales l
  WHERE r.categories_id = o.id AND o.slug = 'don-ghe-bang' AND n.slug = 'ghe-bar' AND r.path = 'categories' AND l._parent_id = r.parent_id AND l._locale = 'vi' AND l.name ILIKE '%quầy bar%';
  DELETE FROM _products_v_rels r USING categories o, _products_v_locales l
  WHERE r.categories_id = o.id AND o.slug = 'don-ghe-bang' AND r.path = 'version.categories' AND l._parent_id = r.parent_id AND l._locale = 'vi' AND l.version_name ILIKE '%quầy bar%'
    AND EXISTS (SELECT 1 FROM _products_v_rels x JOIN categories c ON c.id = x.categories_id WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug = 'ghe-bar');
  UPDATE _products_v_rels r SET categories_id = n.id FROM categories o, categories n, _products_v_locales l
  WHERE r.categories_id = o.id AND o.slug = 'don-ghe-bang' AND n.slug = 'ghe-bar' AND r.path = 'version.categories' AND l._parent_id = r.parent_id AND l._locale = 'vi' AND l.version_name ILIKE '%quầy bar%';
  UPDATE products p SET primary_category_id = n.id FROM categories o, categories n, products_locales l WHERE p.primary_category_id = o.id AND o.slug = 'tu-dau-giuong-tu-hoc-keo' AND n.slug = 'tu-chen' AND l._parent_id = p.id AND l._locale = 'vi' AND l.name NOT ILIKE '%đầu giường%';
  UPDATE _products_v p SET version_primary_category_id = n.id FROM categories o, categories n, _products_v_locales l WHERE p.version_primary_category_id = o.id AND o.slug = 'tu-dau-giuong-tu-hoc-keo' AND n.slug = 'tu-chen' AND l._parent_id = p.id AND l._locale = 'vi' AND l.version_name NOT ILIKE '%đầu giường%';
  DELETE FROM products_rels r USING categories o, products_locales l
  WHERE r.categories_id = o.id AND o.slug = 'tu-dau-giuong-tu-hoc-keo' AND r.path = 'categories' AND l._parent_id = r.parent_id AND l._locale = 'vi' AND l.name NOT ILIKE '%đầu giường%'
    AND EXISTS (SELECT 1 FROM products_rels x JOIN categories c ON c.id = x.categories_id WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug = 'tu-chen');
  UPDATE products_rels r SET categories_id = n.id FROM categories o, categories n, products_locales l
  WHERE r.categories_id = o.id AND o.slug = 'tu-dau-giuong-tu-hoc-keo' AND n.slug = 'tu-chen' AND r.path = 'categories' AND l._parent_id = r.parent_id AND l._locale = 'vi' AND l.name NOT ILIKE '%đầu giường%';
  DELETE FROM _products_v_rels r USING categories o, _products_v_locales l
  WHERE r.categories_id = o.id AND o.slug = 'tu-dau-giuong-tu-hoc-keo' AND r.path = 'version.categories' AND l._parent_id = r.parent_id AND l._locale = 'vi' AND l.version_name NOT ILIKE '%đầu giường%'
    AND EXISTS (SELECT 1 FROM _products_v_rels x JOIN categories c ON c.id = x.categories_id WHERE x.parent_id = r.parent_id AND x.path = r.path AND c.slug = 'tu-chen');
  UPDATE _products_v_rels r SET categories_id = n.id FROM categories o, categories n, _products_v_locales l
  WHERE r.categories_id = o.id AND o.slug = 'tu-dau-giuong-tu-hoc-keo' AND n.slug = 'tu-chen' AND r.path = 'version.categories' AND l._parent_id = r.parent_id AND l._locale = 'vi' AND l.version_name NOT ILIKE '%đầu giường%';

  UPDATE categories SET show_in_mega_menu = false, "order" = 99 WHERE slug IN ('ban-tho', 'sofa-ghe', 'tu-ke', 'giuong-tu-dau-giuong', 'tu-tho');`

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "room_images" ADD COLUMN "phong_khach_vi_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_khach_vi_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_khach_vi_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_ngu_vi_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_ngu_vi_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_ngu_vi_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_an_vi_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_an_vi_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_an_vi_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_lam_viec_vi_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_lam_viec_vi_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_lam_viec_vi_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_tho_vi_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_tho_vi_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "phong_tho_vi_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "men_goi_nhung_vi_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "men_goi_nhung_vi_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "men_goi_nhung_vi_card_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "men_goi_nhung_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "men_goi_nhung_mobile_id" integer;
  ALTER TABLE "room_images" ADD COLUMN "men_goi_nhung_card_id" integer;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_khach_vi_id_media_id_fk" FOREIGN KEY ("phong_khach_vi_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_khach_vi_mobile_id_media_id_fk" FOREIGN KEY ("phong_khach_vi_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_khach_vi_card_id_media_id_fk" FOREIGN KEY ("phong_khach_vi_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_ngu_vi_id_media_id_fk" FOREIGN KEY ("phong_ngu_vi_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_ngu_vi_mobile_id_media_id_fk" FOREIGN KEY ("phong_ngu_vi_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_ngu_vi_card_id_media_id_fk" FOREIGN KEY ("phong_ngu_vi_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_an_vi_id_media_id_fk" FOREIGN KEY ("phong_an_vi_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_an_vi_mobile_id_media_id_fk" FOREIGN KEY ("phong_an_vi_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_an_vi_card_id_media_id_fk" FOREIGN KEY ("phong_an_vi_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_lam_viec_vi_id_media_id_fk" FOREIGN KEY ("phong_lam_viec_vi_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_lam_viec_vi_mobile_id_media_id_fk" FOREIGN KEY ("phong_lam_viec_vi_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_lam_viec_vi_card_id_media_id_fk" FOREIGN KEY ("phong_lam_viec_vi_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_tho_vi_id_media_id_fk" FOREIGN KEY ("phong_tho_vi_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_tho_vi_mobile_id_media_id_fk" FOREIGN KEY ("phong_tho_vi_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_phong_tho_vi_card_id_media_id_fk" FOREIGN KEY ("phong_tho_vi_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_men_goi_nhung_vi_id_media_id_fk" FOREIGN KEY ("men_goi_nhung_vi_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_men_goi_nhung_vi_mobile_id_media_id_fk" FOREIGN KEY ("men_goi_nhung_vi_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_men_goi_nhung_vi_card_id_media_id_fk" FOREIGN KEY ("men_goi_nhung_vi_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_men_goi_nhung_id_media_id_fk" FOREIGN KEY ("men_goi_nhung_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_men_goi_nhung_mobile_id_media_id_fk" FOREIGN KEY ("men_goi_nhung_mobile_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "room_images" ADD CONSTRAINT "room_images_men_goi_nhung_card_id_media_id_fk" FOREIGN KEY ("men_goi_nhung_card_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "room_images_phong_khach_vi_idx" ON "room_images" USING btree ("phong_khach_vi_id");
  CREATE INDEX "room_images_phong_khach_vi_mobile_idx" ON "room_images" USING btree ("phong_khach_vi_mobile_id");
  CREATE INDEX "room_images_phong_khach_vi_card_idx" ON "room_images" USING btree ("phong_khach_vi_card_id");
  CREATE INDEX "room_images_phong_ngu_vi_idx" ON "room_images" USING btree ("phong_ngu_vi_id");
  CREATE INDEX "room_images_phong_ngu_vi_mobile_idx" ON "room_images" USING btree ("phong_ngu_vi_mobile_id");
  CREATE INDEX "room_images_phong_ngu_vi_card_idx" ON "room_images" USING btree ("phong_ngu_vi_card_id");
  CREATE INDEX "room_images_phong_an_vi_idx" ON "room_images" USING btree ("phong_an_vi_id");
  CREATE INDEX "room_images_phong_an_vi_mobile_idx" ON "room_images" USING btree ("phong_an_vi_mobile_id");
  CREATE INDEX "room_images_phong_an_vi_card_idx" ON "room_images" USING btree ("phong_an_vi_card_id");
  CREATE INDEX "room_images_phong_lam_viec_vi_idx" ON "room_images" USING btree ("phong_lam_viec_vi_id");
  CREATE INDEX "room_images_phong_lam_viec_vi_mobile_idx" ON "room_images" USING btree ("phong_lam_viec_vi_mobile_id");
  CREATE INDEX "room_images_phong_lam_viec_vi_card_idx" ON "room_images" USING btree ("phong_lam_viec_vi_card_id");
  CREATE INDEX "room_images_phong_tho_vi_idx" ON "room_images" USING btree ("phong_tho_vi_id");
  CREATE INDEX "room_images_phong_tho_vi_mobile_idx" ON "room_images" USING btree ("phong_tho_vi_mobile_id");
  CREATE INDEX "room_images_phong_tho_vi_card_idx" ON "room_images" USING btree ("phong_tho_vi_card_id");
  CREATE INDEX "room_images_men_goi_nhung_vi_idx" ON "room_images" USING btree ("men_goi_nhung_vi_id");
  CREATE INDEX "room_images_men_goi_nhung_vi_mobile_idx" ON "room_images" USING btree ("men_goi_nhung_vi_mobile_id");
  CREATE INDEX "room_images_men_goi_nhung_vi_card_idx" ON "room_images" USING btree ("men_goi_nhung_vi_card_id");
  CREATE INDEX "room_images_men_goi_nhung_idx" ON "room_images" USING btree ("men_goi_nhung_id");
  CREATE INDEX "room_images_men_goi_nhung_mobile_idx" ON "room_images" USING btree ("men_goi_nhung_mobile_id");
  CREATE INDEX "room_images_men_goi_nhung_card_idx" ON "room_images" USING btree ("men_goi_nhung_card_id");`)
  await db.execute(categoryData)
}

// Chỉ hoàn tác cột ảnh; dữ liệu danh mục không tự hoàn tác.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_khach_vi_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_khach_vi_mobile_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_khach_vi_card_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_ngu_vi_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_ngu_vi_mobile_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_ngu_vi_card_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_an_vi_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_an_vi_mobile_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_an_vi_card_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_lam_viec_vi_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_lam_viec_vi_mobile_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_lam_viec_vi_card_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_tho_vi_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_tho_vi_mobile_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_phong_tho_vi_card_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_men_goi_nhung_vi_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_men_goi_nhung_vi_mobile_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_men_goi_nhung_vi_card_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_men_goi_nhung_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_men_goi_nhung_mobile_id_media_id_fk";
  
  ALTER TABLE "room_images" DROP CONSTRAINT "room_images_men_goi_nhung_card_id_media_id_fk";
  
  DROP INDEX "room_images_phong_khach_vi_idx";
  DROP INDEX "room_images_phong_khach_vi_mobile_idx";
  DROP INDEX "room_images_phong_khach_vi_card_idx";
  DROP INDEX "room_images_phong_ngu_vi_idx";
  DROP INDEX "room_images_phong_ngu_vi_mobile_idx";
  DROP INDEX "room_images_phong_ngu_vi_card_idx";
  DROP INDEX "room_images_phong_an_vi_idx";
  DROP INDEX "room_images_phong_an_vi_mobile_idx";
  DROP INDEX "room_images_phong_an_vi_card_idx";
  DROP INDEX "room_images_phong_lam_viec_vi_idx";
  DROP INDEX "room_images_phong_lam_viec_vi_mobile_idx";
  DROP INDEX "room_images_phong_lam_viec_vi_card_idx";
  DROP INDEX "room_images_phong_tho_vi_idx";
  DROP INDEX "room_images_phong_tho_vi_mobile_idx";
  DROP INDEX "room_images_phong_tho_vi_card_idx";
  DROP INDEX "room_images_men_goi_nhung_vi_idx";
  DROP INDEX "room_images_men_goi_nhung_vi_mobile_idx";
  DROP INDEX "room_images_men_goi_nhung_vi_card_idx";
  DROP INDEX "room_images_men_goi_nhung_idx";
  DROP INDEX "room_images_men_goi_nhung_mobile_idx";
  DROP INDEX "room_images_men_goi_nhung_card_idx";
  ALTER TABLE "room_images" DROP COLUMN "phong_khach_vi_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_khach_vi_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_khach_vi_card_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_ngu_vi_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_ngu_vi_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_ngu_vi_card_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_an_vi_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_an_vi_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_an_vi_card_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_lam_viec_vi_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_lam_viec_vi_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_lam_viec_vi_card_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_tho_vi_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_tho_vi_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "phong_tho_vi_card_id";
  ALTER TABLE "room_images" DROP COLUMN "men_goi_nhung_vi_id";
  ALTER TABLE "room_images" DROP COLUMN "men_goi_nhung_vi_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "men_goi_nhung_vi_card_id";
  ALTER TABLE "room_images" DROP COLUMN "men_goi_nhung_id";
  ALTER TABLE "room_images" DROP COLUMN "men_goi_nhung_mobile_id";
  ALTER TABLE "room_images" DROP COLUMN "men_goi_nhung_card_id";`)
}
