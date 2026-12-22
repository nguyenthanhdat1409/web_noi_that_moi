import { mapProductCard, str } from '../cms';
import type { CardProduct } from '../product';

export type CatalogCard = CardProduct & { shortDescription?: string; styles?: string[] };

/** Extra catalogue fields shared by search results, saved collections and styles. */
export function catalogCard(doc: Parameters<typeof mapProductCard>[0]): CatalogCard | null {
  const card: CatalogCard | null = mapProductCard(doc);
  if (!card) return null;
  const description = str(doc.shortDescription);
  if (description) card.shortDescription = description;
  if (Array.isArray(doc.styles)) card.styles = doc.styles;
  return card;
}
