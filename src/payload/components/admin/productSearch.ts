import { normalizeQuery } from '@/lib/catalog/facets';

// Keep literal name/SKU matches for drafts without derived text. The third branch
// uses the same word prefixes as the storefront and stays inside any active filters.
export function addProductSearch(params: URLSearchParams, term: string, root = 'where') {
  const raw = term.trim();
  if (!raw) return;
  params.set(`${root}[or][0][name][like]`, raw);
  params.set(`${root}[or][1][code][like]`, raw);
  const normalized = normalizeQuery(raw);
  if (normalized) normalized.split(' ').slice(0, 8).forEach((word, i) => {
    params.set(`${root}[or][2][and][${i}][searchText][contains]`, ` ${word}`);
  });
}
