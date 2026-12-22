import { ROOM_GROUPS, roomFilterSlugs } from '../../../data/catalog';
import { normalizeSearch } from '../../../lib/catalog/facets';

export type ID = string | number;
export type Relation = ID | { id: ID };
export type Category = { id: ID; title: string; slug: string; parent?: Relation | null };
export type MenuGroup = { href?: string; items?: { href?: string }[] };
export const relID = (value: Relation) => (typeof value === 'object' ? value.id : value);
export const matches = (label: string, query: string) => normalizeSearch(label).includes(normalizeSearch(query));

export function categoryTree(categories: Category[]) {
  const byID = new Map(categories.map((c) => [String(c.id), c]));
  function path(id: ID) {
    const nodes: Category[] = [];
    let current = byID.get(String(id));
    while (current && !nodes.includes(current)) {
      nodes.unshift(current);
      current = current.parent == null ? undefined : byID.get(String(relID(current.parent)));
    }
    return nodes;
  }
  const options = categories
    .map((c) => ({
      value: String(c.id),
      label: path(c.id)
        .map((node) => node.title)
        .join(' > '),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'vi'));
  return { byID, path, options };
}

export function roomNames(selected: string[], categories: Category[], menu: MenuGroup[]) {
  const slugs = new Set(categories.map((c) => c.slug));
  return ROOM_GROUPS.filter((room) => {
    if (selected.length) return selected.includes(room.slug);
    const group = menu.find((g) => g.href?.replace(/\/$/, '') === '/' + room.slug);
    const cms = group?.items?.flatMap((item) => /^\/danh-muc\/([a-z0-9-]+)\/?$/.exec(item.href ?? '')?.[1] ?? []) ?? [];
    return [...(cms.length ? cms : room.cats), ...roomFilterSlugs(room.slug)].some((slug) => slugs.has(slug));
  }).map((room) => room.title);
}
