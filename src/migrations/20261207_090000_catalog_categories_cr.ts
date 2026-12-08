import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// CR danh mục (12/2026, sheet "Tự thiết kế") – chỉ chuyển DỮ LIỆU, không đổi schema:
//   1. Cây danh mục: theo PHÒNG → theo LOẠI (Sofa & ghế · Bàn · Giường & tủ đầu giường · Tủ & kệ · Bàn thờ · Đèn & trang trí).
//      Danh mục con cũ được giữ id (đổi cha / đổi tên) nên sản phẩm vẫn gắn đúng; "Đèn gốm" gộp vào "Đèn";
//      sản phẩm "Tủ sơn màu" → nhóm "Tủ & kệ" + bộ sưu tập "Tủ sơn màu"; sản phẩm chỉ gắn phòng → nhóm loại gần nhất.
//      6 danh mục phòng cũ bị xoá (phòng giờ là Menu "Theo phòng").
//   2. Bộ sưu tập "Dòng thiết kế": Phản Nan, Chân Xéo, Tay Nắm Đồng, Tủ sơn màu (tạo nếu chưa có, tự gắn sản phẩm theo tên/chất liệu).
//   3. Menu điều hướng: Menu "Theo phòng" = 5 phòng → danh mục loại; menu chính bỏ Bộ sưu tập / Phong cách / Không gian
//      (Bộ sưu tập thành menu xổ xuống cố định).
// Mọi bước tra theo slug + có điều kiện → chạy được trên DB đã seed hay DB thật, chạy lại không nhân đôi dữ liệu.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  // Một lệnh execute duy nhất (nhiều câu SQL, không tham số): bảng tạm cr_* sống trong cùng một phiên kết nối.
  const parts: ReturnType<typeof sql>[] = []
  // ---------------------------------------------------------------- 1. Danh mục
  parts.push(sql`
  CREATE TEMP TABLE cr_cat (slug varchar PRIMARY KEY, parent varchar, ord int, vi varchar, en varchar, old varchar);
  INSERT INTO cr_cat (slug, parent, ord, vi, en, old) VALUES
    ('sofa-ghe', NULL, 0, 'Sofa & ghế', 'Sofas & chairs', NULL),
    ('sofa-2-3-cho', 'sofa-ghe', 0, 'Sofa 2–3 chỗ', '2–3 seater sofas', NULL),
    ('sofa-goc-chu-l', 'sofa-ghe', 1, 'Sofa góc chữ L', 'L-shaped sofas', NULL),
    ('sofa-go-daybed', 'sofa-ghe', 2, 'Sofa gỗ – daybed', 'Wooden sofas & daybeds', NULL),
    ('ghe-don', 'sofa-ghe', 3, 'Ghế đơn', 'Armchairs', NULL),
    ('ghe-an', 'sofa-ghe', 4, 'Ghế ăn', 'Dining chairs', NULL),
    ('don-ghe-bang', 'sofa-ghe', 5, 'Đôn – ghế băng', 'Stools & benches', NULL),
    ('ban', NULL, 1, 'Bàn', 'Tables', NULL),
    ('ban-an', 'ban', 0, 'Bàn ăn', 'Dining tables', NULL),
    ('ban-lam-viec', 'ban', 1, 'Bàn làm việc', 'Desks', NULL),
    ('ban-tra-ban-cafe', 'ban', 2, 'Bàn trà – bàn cafe', 'Coffee tables', 'ban-cafe'),
    ('ban-console', 'ban', 3, 'Bàn console', 'Console tables', NULL),
    ('ban-goc', 'ban', 4, 'Bàn góc', 'Side tables', 'ban-ben'),
    ('giuong-tu-dau-giuong', NULL, 2, 'Giường & tủ đầu giường', 'Beds & bedside tables', NULL),
    ('giuong-go', 'giuong-tu-dau-giuong', 0, 'Giường gỗ', 'Wooden beds', NULL),
    ('giuong-boc-vai', 'giuong-tu-dau-giuong', 1, 'Giường bọc vải', 'Upholstered beds', NULL),
    ('tu-dau-giuong-tu-hoc-keo', 'giuong-tu-dau-giuong', 2, 'Tủ đầu giường – tủ hộc kéo', 'Bedside tables & chests', 'tu-dau-giuong-tu-hoc'),
    ('tu-ke', NULL, 3, 'Tủ & kệ', 'Cabinets & shelving', NULL),
    ('ke-tivi', 'tu-ke', 0, 'Kệ tivi', 'TV consoles', NULL),
    ('ke-sach-tu-sach', 'tu-ke', 1, 'Kệ sách – tủ sách', 'Bookcases', NULL),
    ('tu-chen', 'tu-ke', 2, 'Tủ chén', 'Sideboards', NULL),
    ('ban-tho', NULL, 4, 'Bàn thờ', 'Altars', NULL),
    ('ban-tho-dung', 'ban-tho', 0, 'Bàn thờ đứng', 'Standing altars', NULL),
    ('tu-tho', 'ban-tho', 1, 'Tủ thờ', 'Altar cabinets', NULL),
    ('den-trang-tri', NULL, 5, 'Đèn & trang trí', 'Lighting & decor', NULL),
    ('den', 'den-trang-tri', 0, 'Đèn', 'Lamps', NULL),
    ('tuong-go', 'den-trang-tri', 1, 'Tượng gỗ', 'Wood sculptures', NULL),
    ('guong', 'den-trang-tri', 2, 'Gương', 'Mirrors', NULL),
    ('gom-su', 'den-trang-tri', 3, 'Gốm sứ', 'Ceramics', NULL),
    ('tranh', 'den-trang-tri', 4, 'Tranh', 'Wall art', 'tranh-trang-tri');

  -- Phòng cũ → nhóm loại cho sản phẩm CHỈ gắn phòng (không có danh mục con nào).
  CREATE TEMP TABLE cr_room (slug varchar PRIMARY KEY, fallback varchar);
  INSERT INTO cr_room (slug, fallback) VALUES
    ('phong-khach', 'sofa-ghe'), ('phong-an', 'ban'), ('phong-ngu', 'tu-ke'),
    ('phong-lam-viec', 'ban'), ('tu-son-mau', 'tu-ke'), ('phu-kien', 'den-trang-tri');

  -- Đổi slug danh mục con (giữ id → giữ sản phẩm đã gắn).
  UPDATE categories c SET slug = m.slug
  FROM cr_cat m
  WHERE m.old IS NOT NULL AND c.slug = m.old AND NOT EXISTS (SELECT 1 FROM categories x WHERE x.slug = m.slug);

  -- Tạo danh mục còn thiếu (nhóm mới + mục con DB chưa có).
  INSERT INTO categories (slug, "order", show_in_mega_menu)
  SELECT m.slug, m.ord, true FROM cr_cat m WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = m.slug);

  -- Gắn cha + thứ tự.
  UPDATE categories c SET parent_id = p.id, "order" = m.ord, updated_at = now()
  FROM cr_cat m LEFT JOIN categories p ON p.slug = m.parent
  WHERE c.slug = m.slug;

  -- Tên VI / EN.
  UPDATE categories_locales l SET title = CASE l._locale WHEN 'en' THEN m.en ELSE m.vi END
  FROM cr_cat m JOIN categories c ON c.slug = m.slug
  WHERE l._parent_id = c.id AND l._locale IN ('vi', 'en');
  INSERT INTO categories_locales (title, _locale, _parent_id)
  SELECT CASE loc WHEN 'en' THEN m.en ELSE m.vi END, loc::"_locales", c.id
  FROM cr_cat m JOIN categories c ON c.slug = m.slug CROSS JOIN (VALUES ('vi'), ('en')) v(loc)
  WHERE NOT EXISTS (SELECT 1 FROM categories_locales l WHERE l._parent_id = c.id AND l._locale = loc::"_locales");`)

  // Chuyển liên kết sản phẩm ↔ danh mục (bảng chính + mọi phiên bản), rồi xoá danh mục cũ.
  // Bảng phiên bản (_products_v_rels) lưu path dạng "version.<field>".
  for (const [rels, catPath] of [['products_rels', 'categories'], ['_products_v_rels', 'version.categories']] as const) {
    const t = sql.raw(`"${rels}"`)
    const p = sql.raw(`'${catPath}'`)
    parts.push(sql`
    -- Sản phẩm chỉ gắn phòng cũ → thêm nhóm loại tương ứng.
    INSERT INTO ${t} ("order", parent_id, path, categories_id)
    SELECT DISTINCT ON (r.parent_id) 1000, r.parent_id, ${p}, f.id
    FROM ${t} r
    JOIN categories room ON room.id = r.categories_id
    JOIN cr_room cr ON cr.slug = room.slug AND room.parent_id IS NULL
    JOIN categories f ON f.slug = cr.fallback
    WHERE r.path = ${p}
      AND NOT EXISTS (
        SELECT 1 FROM ${t} o JOIN categories oc ON oc.id = o.categories_id
        WHERE o.parent_id = r.parent_id AND o.path = ${p}
          AND NOT (oc.parent_id IS NULL AND oc.slug IN (SELECT slug FROM cr_room)))
    ORDER BY r.parent_id, r."order";

    -- "Đèn gốm" → "Đèn"; "Tủ sơn màu" (mục con) → nhóm "Tủ & kệ".
    UPDATE ${t} r SET categories_id = n.id
    FROM categories o, categories n
    WHERE r.path = ${p} AND r.categories_id = o.id
      AND ((o.slug = 'den-gom' AND n.slug = 'den') OR (o.slug = 'tu-son-mau-tu-son-mau' AND n.slug = 'tu-ke'))
      AND NOT EXISTS (SELECT 1 FROM ${t} d WHERE d.parent_id = r.parent_id AND d.path = ${p} AND d.categories_id = n.id);`)
  }

  // ---------------------------------------------------------------- 2. Bộ sưu tập "Dòng thiết kế"
  parts.push(sql`
  CREATE TEMP TABLE cr_line (slug varchar PRIMARY KEY, vi varchar, en varchar, ord int, pattern varchar);
  INSERT INTO cr_line VALUES
    ('phan-nan', 'Phản Nan', 'Slatted', 0, '%phản nan%'),
    ('chan-xeo', 'Chân Xéo', 'Splayed leg', 1, '%chân xéo%'),
    ('tay-nam-dong', 'Tay Nắm Đồng', 'Brass handle', 2, '%tay nắm đồng%'),
    ('tu-son-mau', 'Tủ sơn màu', 'Painted cabinets', 3, '%sơn màu%');

  INSERT INTO product_collections (slug, _status)
  SELECT slug, 'published' FROM cr_line l WHERE NOT EXISTS (SELECT 1 FROM product_collections pc WHERE pc.slug = l.slug);
  INSERT INTO product_collections_locales (title, kicker, _locale, _parent_id)
  SELECT CASE loc WHEN 'en' THEN l.en ELSE l.vi END, CASE loc WHEN 'en' THEN 'Design line' ELSE 'Dòng thiết kế' END, loc::"_locales", pc.id
  FROM cr_line l JOIN product_collections pc ON pc.slug = l.slug CROSS JOIN (VALUES ('vi'), ('en')) v(loc)
  WHERE NOT EXISTS (SELECT 1 FROM product_collections_locales x WHERE x._parent_id = pc.id AND x._locale = loc::"_locales");

  -- Sản phẩm thuộc dòng: tên/chất liệu (VI) khớp mẫu, hoặc đang ở mục con "Tủ sơn màu" cũ.
  CREATE TEMP TABLE cr_line_prod AS
  SELECT DISTINCT pc.id AS col_id, p.id AS product_id
  FROM cr_line l
  JOIN product_collections pc ON pc.slug = l.slug
  JOIN products p ON p.deleted_at IS NULL
  LEFT JOIN products_locales pl ON pl._parent_id = p.id AND pl._locale = 'vi'
  WHERE lower(coalesce(pl.name, '') || ' ' || coalesce(pl.material, '')) LIKE l.pattern
     OR (l.slug = 'tu-son-mau' AND EXISTS (
          SELECT 1 FROM products_rels r JOIN categories c ON c.id = r.categories_id
          WHERE r.parent_id = p.id AND r.path = 'categories' AND c.slug = 'tu-son-mau-tu-son-mau'));

  -- Bộ sưu tập → sản phẩm (bảng chính + phiên bản mới nhất nếu có).
  INSERT INTO product_collections_rels ("order", parent_id, path, products_id)
  SELECT 1000 + row_number() OVER (PARTITION BY x.col_id ORDER BY x.product_id), x.col_id, 'products', x.product_id
  FROM cr_line_prod x
  WHERE NOT EXISTS (SELECT 1 FROM product_collections_rels r WHERE r.parent_id = x.col_id AND r.path = 'products' AND r.products_id = x.product_id);
  INSERT INTO _product_collections_v_rels ("order", parent_id, path, products_id)
  SELECT 1000 + row_number() OVER (PARTITION BY v.id ORDER BY x.product_id), v.id, 'version.products', x.product_id
  FROM cr_line_prod x JOIN _product_collections_v v ON v.parent_id = x.col_id AND v.latest
  WHERE NOT EXISTS (SELECT 1 FROM _product_collections_v_rels r WHERE r.parent_id = v.id AND r.path = 'version.products' AND r.products_id = x.product_id);

  -- Sản phẩm → bộ sưu tập (trường "Bộ sưu tập" của sản phẩm).
  INSERT INTO products_rels ("order", parent_id, path, product_collections_id)
  SELECT 1000, x.product_id, 'collections', x.col_id FROM cr_line_prod x
  WHERE NOT EXISTS (SELECT 1 FROM products_rels r WHERE r.parent_id = x.product_id AND r.path = 'collections' AND r.product_collections_id = x.col_id);
  INSERT INTO _products_v_rels ("order", parent_id, path, product_collections_id)
  SELECT 1000, v.id, 'version.collections', x.col_id FROM cr_line_prod x JOIN _products_v v ON v.parent_id = x.product_id AND v.latest
  WHERE NOT EXISTS (SELECT 1 FROM _products_v_rels r WHERE r.parent_id = v.id AND r.path = 'version.collections' AND r.product_collections_id = x.col_id);`)

  // ---------------------------------------------------------------- 3. Trang chủ "Không gian" + xoá danh mục cũ
  parts.push(sql`
  -- Giữ ảnh danh mục phòng sắp xoá cho thẻ "Không gian" (trang chủ / trang CMS); link Phụ kiện → Đèn & trang trí.
  UPDATE homepage_blocks_spaces_items i SET image_id = c.image_id FROM categories c
  WHERE i.category_id = c.id AND i.image_id IS NULL AND c.image_id IS NOT NULL AND c.slug IN (SELECT slug FROM cr_room);
  UPDATE pages_blocks_spaces_items i SET image_id = c.image_id FROM categories c
  WHERE i.category_id = c.id AND i.image_id IS NULL AND c.image_id IS NOT NULL AND c.slug IN (SELECT slug FROM cr_room);
  UPDATE homepage_blocks_spaces_items i SET href = '/' || c.slug FROM categories c
  WHERE i.category_id = c.id AND (i.href IS NULL OR i.href = '') AND c.slug IN (SELECT slug FROM cr_room);
  UPDATE pages_blocks_spaces_items i SET href = '/' || c.slug FROM categories c
  WHERE i.category_id = c.id AND (i.href IS NULL OR i.href = '') AND c.slug IN (SELECT slug FROM cr_room);
  UPDATE homepage_blocks_spaces_items SET href = '/danh-muc/den-trang-tri' WHERE href = '/phu-kien';
  UPDATE pages_blocks_spaces_items SET href = '/danh-muc/den-trang-tri' WHERE href = '/phu-kien';
  UPDATE homepage_blocks_spaces_items SET href = '/bo-suu-tap/tu-son-mau' WHERE href = '/tu-son-mau';
  UPDATE pages_blocks_spaces_items SET href = '/bo-suu-tap/tu-son-mau' WHERE href = '/tu-son-mau';

  -- Xoá phòng cũ + "Đèn gốm" + mục con "Tủ sơn màu" (liên kết sản phẩm còn lại tự xoá theo FK cascade).
  UPDATE categories SET parent_id = NULL
  WHERE parent_id IN (SELECT id FROM categories WHERE parent_id IS NULL AND slug IN (SELECT slug FROM cr_room));
  DELETE FROM categories
  WHERE (parent_id IS NULL AND slug IN (SELECT slug FROM cr_room)) OR slug IN ('den-gom', 'tu-son-mau-tu-son-mau');`)

  // ---------------------------------------------------------------- 4. Menu điều hướng
  parts.push(sql`
  INSERT INTO "navigation" ("id") SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM "navigation");

  -- Menu chính: Bộ sưu tập thành menu xổ xuống cố định; Phong cách nằm trong Bộ sưu tập; Không gian bỏ khỏi menu.
  DELETE FROM navigation_main_nav WHERE href IN ('/#bo-suu-tap', '/bo-suu-tap', '/phong-cach', '/khong-gian', '/lien-he');
  UPDATE navigation_main_nav n SET _order = s.rn
  FROM (SELECT id, row_number() OVER (PARTITION BY _parent_id ORDER BY _order) rn FROM navigation_main_nav) s WHERE s.id = n.id;

  -- Menu "Theo phòng": 5 phòng, mục con = danh mục loại.
  -- img = ảnh đúng phòng trong thư viện media (ảnh cũ bị lệch: Phòng khách là ảnh bàn ăn bày gốm, Phòng ăn là sofa,
  -- Phòng ngủ là vải + chén bát). Không có file đó → giữ ảnh đang chọn của phòng.
  CREATE TEMP TABLE cr_nav_room (href varchar PRIMARY KEY, ord int, vi varchar, en varchar, img_from varchar[], img varchar);
  INSERT INTO cr_nav_room VALUES
    ('/phong-khach', 1, 'Phòng khách', 'Living room', ARRAY['/phong-khach'], '1796197770866_9185921277832284005_9185921277832284005_23d4c4051b32209c8740803b131d8a9f.jpg'),
    ('/phong-an', 2, 'Phòng ăn', 'Dining room', ARRAY['/phong-an'], 'ban852-1.webp'),
    ('/phong-ngu', 3, 'Phòng ngủ', 'Bedroom', ARRAY['/phong-ngu'], 'bed4-1.webp'),
    ('/phong-lam-viec', 4, 'Phòng làm việc', 'Home office', ARRAY['/phong-lam-viec'], 'desk-1.webp'),
    ('/phong-tho', 5, 'Thờ cúng', 'Altar', ARRAY['/phong-tho', '/tu-son-mau'], 'tho753f-1.webp');
  CREATE TEMP TABLE cr_nav_item (room varchar, ord int, slug varchar);
  INSERT INTO cr_nav_item VALUES
    ('/phong-khach', 1, 'sofa-2-3-cho'), ('/phong-khach', 2, 'sofa-goc-chu-l'), ('/phong-khach', 3, 'sofa-go-daybed'),
    ('/phong-khach', 4, 'ban-tra-ban-cafe'), ('/phong-khach', 5, 'ke-tivi'),
    ('/phong-an', 1, 'ban-an'), ('/phong-an', 2, 'ghe-an'), ('/phong-an', 3, 'tu-chen'),
    ('/phong-ngu', 1, 'giuong-go'), ('/phong-ngu', 2, 'giuong-boc-vai'), ('/phong-ngu', 3, 'tu-dau-giuong-tu-hoc-keo'),
    ('/phong-lam-viec', 1, 'ban-lam-viec'), ('/phong-lam-viec', 2, 'ke-sach-tu-sach'),
    ('/phong-tho', 1, 'ban-tho-dung'), ('/phong-tho', 2, 'tu-tho');

  CREATE TEMP TABLE cr_nav_new AS
  SELECT r.*, substr(md5(random()::text || r.href), 1, 24) AS rid,
         COALESCE(
           (SELECT md.id FROM media md WHERE md.filename = r.img ORDER BY md.id LIMIT 1),
           (SELECT m.image_id FROM navigation_mega_menu m WHERE m.href = ANY (r.img_from) AND m.image_id IS NOT NULL
            ORDER BY array_position(r.img_from, m.href::varchar) LIMIT 1)
         ) AS image_id
  FROM cr_nav_room r;

  DELETE FROM navigation_mega_menu;
  INSERT INTO navigation_mega_menu (_order, _parent_id, id, href, image_id)
  SELECT n.ord, nav.id, n.rid, n.href, n.image_id FROM cr_nav_new n, (SELECT id FROM "navigation" ORDER BY id LIMIT 1) nav;
  INSERT INTO navigation_mega_menu_locales (title, _locale, _parent_id)
  SELECT CASE loc WHEN 'en' THEN n.en ELSE n.vi END, loc::"_locales", n.rid FROM cr_nav_new n CROSS JOIN (VALUES ('vi'), ('en')) v(loc);

  CREATE TEMP TABLE cr_nav_item_new AS
  SELECT i.*, n.rid AS parent_rid, substr(md5(random()::text || i.room || i.slug), 1, 24) AS iid
  FROM cr_nav_item i JOIN cr_nav_new n ON n.href = i.room;
  INSERT INTO navigation_mega_menu_items (_order, _parent_id, id, href)
  SELECT i.ord, i.parent_rid, i.iid, '/danh-muc/' || i.slug FROM cr_nav_item_new i;
  INSERT INTO navigation_mega_menu_items_locales (label, _locale, _parent_id)
  SELECT CASE loc WHEN 'en' THEN m.en ELSE m.vi END, loc::"_locales", i.iid
  FROM cr_nav_item_new i JOIN cr_cat m ON m.slug = i.slug CROSS JOIN (VALUES ('vi'), ('en')) v(loc);

  DROP TABLE cr_cat, cr_room, cr_line, cr_line_prod, cr_nav_room, cr_nav_item, cr_nav_new, cr_nav_item_new;`)

  await db.execute(sql.join(parts, sql.raw('\n')))
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // Chuyển đổi dữ liệu một chiều (đã xoá danh mục phòng, gộp danh mục) → không tự hoàn tác được.
  // Cần quay lại: khôi phục DB từ bản sao lưu trước khi chạy migration này.
  payload.logger.warn('20261207_090000_catalog_categories_cr: data migration, down() is a no-op')
}
