import { cache } from 'react';
import { getPayloadClient, type Locale } from '../cms';

function ids(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => v && typeof v === 'object' ? v.id : v).filter((v) => v != null).map(String);
}

/** One request-scoped lookup for menu, footer and collection pages. No draft or trashed products. */
export const getPublishedMembership = cache(async (locale: Locale) => {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: 'products', locale, overrideAccess: false, depth: 0, pagination: false, limit: 0,
    where: { _status: { equals: 'published' } },
    select: { categories: true, collections: true },
  });
  const live = new Set<string>();
  const categories = new Set<string>();
  const byCollection = new Map<string, string[]>();
  for (const p of docs) {
    const id = String(p.id);
    live.add(id);
    for (const cat of ids(p.categories)) categories.add(cat);
    for (const col of ids(p.collections)) {
      const members = byCollection.get(col) ?? [];
      members.push(id);
      byCollection.set(col, members);
    }
  }
  // Keep the curator's order, then include products assigned from the product editor.
  const collectionIds = (col: { id?: unknown; products?: unknown }) => [
    ...new Set([...ids(col.products).filter((id) => live.has(id)), ...(byCollection.get(String(col.id)) ?? [])]),
  ];
  return { categories, collectionIds };
});
