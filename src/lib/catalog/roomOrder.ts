import type { RoomSlug } from '@/data/catalog';

const groups: Partial<Record<RoomSlug, string[][]>> = {
  'phong-an': [['ban-an'], ['ghe-an'], ['tu-chen', 'tu', 'tu-son-mau']],
  'phong-lam-viec': [['ban-lam-viec', 'ban'], ['ke-sach-tu-sach']],
  'phong-ngu': [['giuong-go'], ['giuong-boc-vai'], ['tu-dau-giuong-tu-hoc-keo']],
};

export function roomRanks(room: RoomSlug | undefined, tree: Record<string, number[]>) {
  const ranks = new Map<number, number>();
  if (room) groups[room]?.forEach((slugs, rank) => {
    for (const slug of slugs) {
      for (const id of tree[slug] ?? []) if (!ranks.has(id)) ranks.set(id, rank);
    }
  });
  return ranks;
}

type Row = { id: number; categories?: (number | { id: number })[] | null };

// Preserve the existing recommendation order within each group.
export function roomPageIds(rows: Row[], ranks: Map<number, number>, offset: number, limit: number) {
  const buckets: number[][] = [];
  const other: number[] = [];
  for (const row of rows) {
    let best = Infinity;
    for (const category of row.categories ?? []) {
      const id = typeof category === 'number' ? category : category.id;
      best = Math.min(best, ranks.get(id) ?? Infinity);
    }
    if (best === Infinity) other.push(row.id);
    else (buckets[best] ??= []).push(row.id);
  }
  return buckets.flat().concat(other).slice(offset, offset + limit);
}
