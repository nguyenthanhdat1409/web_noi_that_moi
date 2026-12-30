import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Banner trang chủ còn 3 ảnh (góp ý cửa hàng 30/12/2026): gỡ ảnh thứ 4 (sofa trắng + tủ cam) khỏi phần trình chiếu.
// Tìm theo tên tệp nên không gỡ nhầm nếu admin đã đổi thứ tự. Ảnh vẫn còn trong Thư viện ảnh.
// Sửa bản đang đăng và phiên bản mới nhất (form admin đọc từ đó); lịch sử phiên bản cũ giữ nguyên để khôi phục khi cần.
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
const FILE = '1796197770866_9185921277832284005_9185921277832284005_23d4c4051b32209c8740803b131d8a9f.jpg'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM homepage_blocks_hero_slides s USING media m
    WHERE m.id = s.image_id AND m.filename = ${FILE};`)
  await db.execute(sql`
    DELETE FROM _homepage_v_blocks_hero_slides s USING media m, _homepage_v_blocks_hero h, _homepage_v v
    WHERE m.id = s.image_id AND m.filename = ${FILE}
      AND h.id = s._parent_id AND v.id = h._parent_id AND v.latest = true;`)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.warn('20261230_160000_home_hero_three_slides: down() is a no-op, add the image again in admin')
}
