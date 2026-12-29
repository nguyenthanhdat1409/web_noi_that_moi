import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Nút lớn ở banner trang chủ: "Khám phá bộ sưu tập" → "Khám phá sản phẩm", dẫn tới /san-pham.
// (Menu "Bộ sưu tập" đã đổi thành "Thương hiệu".) Chỉ đổi nút đang trỏ tới /bo-suu-tap, cả bản đăng lẫn các phiên bản.
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE homepage_blocks_hero_buttons_locales l
    SET label = CASE l._locale WHEN 'en' THEN 'Explore our products' ELSE 'Khám phá sản phẩm' END
    FROM homepage_blocks_hero_buttons b WHERE b.id = l._parent_id AND b.href IN ('/bo-suu-tap', '#bo-suu-tap', '/#bo-suu-tap');
    UPDATE homepage_blocks_hero_buttons SET href = '/san-pham' WHERE href IN ('/bo-suu-tap', '#bo-suu-tap', '/#bo-suu-tap');
    UPDATE _homepage_v_blocks_hero_buttons_locales l
    SET label = CASE l._locale WHEN 'en' THEN 'Explore our products' ELSE 'Khám phá sản phẩm' END
    FROM _homepage_v_blocks_hero_buttons b WHERE b.id = l._parent_id AND b.href IN ('/bo-suu-tap', '#bo-suu-tap', '/#bo-suu-tap');
    UPDATE _homepage_v_blocks_hero_buttons SET href = '/san-pham' WHERE href IN ('/bo-suu-tap', '#bo-suu-tap', '/#bo-suu-tap');`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Sửa lại trong admin → Trang chủ nếu cần.
}
