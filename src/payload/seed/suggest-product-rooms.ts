// Mặc định xuất đề xuất JSON để duyệt. APPLY_PRODUCT_ROOMS=true để điền vào bản nháp.
// Chỉ tạo bản nháp của sản phẩm chưa gán phòng. Không tự xuất bản.
// npm run payload -- run src/payload/seed/suggest-product-rooms.ts
import { getNavigation, getPayloadClient, mapNavigation } from '../../lib/cms';
import { getCategories } from '../../lib/catalog';
import { categoryTreeIds } from '../../lib/catalog/search';
import { legacyRoomCategories, suggestLegacyRooms } from '../../lib/catalog/roomFilters';

const apply = process.env.APPLY_PRODUCT_ROOMS === 'true';
const payload = await getPayloadClient();
try {
  const [cats, navigation] = await Promise.all([getCategories('vi'), getNavigation('vi')]);
  if (!cats || !navigation) throw new Error('Không đọc được danh mục hoặc menu để đề xuất phòng.');
  const fallback = legacyRoomCategories(mapNavigation(navigation).mega, categoryTreeIds(cats));
  const select = { code: true, categories: true, rooms: true } as const;
  let proposed = 0;
  let applied = 0;
  let unresolved = 0;
  let skipped = 0;
  for (let page = 1; ; page++) {
    const result = await payload.find({
      collection: 'products', locale: 'vi', depth: 0, draft: true, overrideAccess: true,
      select, sort: 'id', page, limit: 200,
    });
    for (const product of result.docs) {
      const rooms = suggestLegacyRooms(product, fallback);
      if (!rooms) {
        skipped++;
        continue;
      }
      if (apply && rooms.length) {
        const current = await payload.findByID({ collection: 'products', id: product.id, depth: 0, draft: true, locale: 'vi' });
        const latest = suggestLegacyRooms(current, fallback);
        if (latest?.length && latest.join() === rooms.join()) {
          await payload.update({ collection: 'products', id: product.id, draft: true, locale: 'vi', data: { rooms, _status: 'draft' } });
          applied++;
        }
      }
      if (rooms.length) proposed++;
      else unresolved++;
      console.log(JSON.stringify({ id: product.id, code: product.code, categories: product.categories, rooms }));
    }
    if (!result.hasNextPage) break;
  }
  console.error(`${apply ? 'Đã lưu nháp ' + applied : 'Dry run'} · Đề xuất ${proposed} · Cần chọn thủ công ${unresolved} · Đã có phòng ${skipped}`);
} finally {
  await payload.destroy();
}
