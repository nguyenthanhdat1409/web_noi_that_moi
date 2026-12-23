import { mapProductCard, str } from '../cms';
import type { Locale } from '../i18n/config';
import type { CardProduct } from '../product';

export type CatalogCard = CardProduct & { shortDescription?: string; styles?: string[] };

type ProductDoc = Parameters<typeof mapProductCard>[0];

export function productName(doc: ProductDoc, locale: Locale) {
  if (locale === 'en' && !str(doc.name)) return [str(doc.code), 'Translation pending'].filter(Boolean).join(' – ');
  return str(doc.name);
}

/** Extra catalogue fields shared by search results, saved collections and styles. */
export function catalogCard(doc: ProductDoc, locale: Locale = 'vi'): CatalogCard | null {
  const name = productName(doc, locale);
  const card: CatalogCard | null = mapProductCard(name === doc.name ? doc : { ...doc, name });
  if (!card) return null;
  const description = str(doc.shortDescription);
  if (description) card.shortDescription = description;
  if (Array.isArray(doc.styles)) card.styles = doc.styles;
  return card;
}
