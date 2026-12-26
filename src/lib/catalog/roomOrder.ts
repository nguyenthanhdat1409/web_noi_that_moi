import type { RoomSlug } from '@/data/catalog';

export const priorities: Record<RoomSlug, string[]> = {
  'phong-khach': ['sofa-2-3-cho', 'sofa-goc-chu-l', 'sofa-go-daybed', 'ghe-don', 'ban-console', 'ban-tra-ban-cafe', 'ke-tivi', 'ban-ben'],
  'phong-an': ['ban-an', 'ghe-an', 'tu-chen', 'tu-ke'],
  'phong-lam-viec': ['ban-lam-viec', 'ke-sach-tu-sach'],
  'phong-ngu': ['giuong-go', 'giuong-boc-vai', 'tu-dau-giuong-tu-hoc-keo'],
  'phong-tho': ['ban-tho', 'ban-tho-dung', 'tu-tho', 'tu-son-mau', 'den-gom', 'den', 'phat-go', 'tuong-go', 'vuon-tuong', 'guong', 'kinh', 'gom-su', 'don-ghe-bang', 'tranh', 'den-trang-tri'],
};

// Stable within each group, including products without a matching category.
export function rankedIds(room: RoomSlug, tree: Record<string, number[]>, docs: { id: number; categories?: unknown }[], cabinetIds = new Set<number>()) {
  const ranks = new Map<number, number>();
  priorities[room].forEach((slug, index) => {
    for (const id of tree[slug] ?? []) if (!ranks.has(id)) ranks.set(id, index);
  });
  return docs.map(({ id, categories }) => {
    const ids = Array.isArray(categories) ? categories : [];
    const cabinetRank = room === 'phong-tho' && cabinetIds.has(id) ? priorities[room].indexOf('tu-son-mau') : Number.MAX_SAFE_INTEGER;
    const rank = Math.min(cabinetRank, ...ids.map(c => ranks.get(Number(c?.id ?? c)) ?? Number.MAX_SAFE_INTEGER));
    return { id, rank };
  }).sort((a, b) => a.rank - b.rank).map(d => d.id);
}
