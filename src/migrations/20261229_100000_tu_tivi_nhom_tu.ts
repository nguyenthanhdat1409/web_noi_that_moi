import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Chuyển "Tủ tivi" sang nhóm Tủ. Bước này được thêm vào 20261229_081500_tu_tivi sau khi migration đó đã chạy trên database live,
// nên cần một migration riêng. Database đã chuyển rồi thì chạy lại không đổi gì.
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    UPDATE categories c SET parent_id = g.id, "order" = 2, updated_at = now()
    FROM categories g WHERE c.slug = 'ke-tivi' AND g.slug = 'tu' AND c.parent_id IS DISTINCT FROM g.id;`)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // 20261229_081500_tu_tivi.down đưa danh mục về nhóm Kệ.
}
