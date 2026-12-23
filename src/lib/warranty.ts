import type { Locale } from './i18n/config';

export function warrantyMonths(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null;
}

export function warrantyTerm(months: number, locale: Locale) {
  return locale === 'vi' ? `${months} tháng` : `${months} ${months === 1 ? 'month' : 'months'}`;
}

export const DEFAULT_WARRANTY_MONTHS = 12;

type Spec = { label: string; value: string };

export function warrantySpecs(specs: Spec[], months: number | null, locale: Locale): Spec[] {
  if (!months) return specs;
  const term = warrantyTerm(months, locale);
  const row = locale === 'vi'
    ? { label: 'Bảo hành', value: `${term} từ ngày giao hàng cho lỗi sản xuất` }
    : { label: 'Warranty', value: `${term} from delivery for manufacturing defects` };
  const isWarranty = (spec: Spec) => /bảo hành|warranty/i.test(spec.label);
  const index = specs.findIndex(isWarranty);
  const result = specs.filter(spec => !isWarranty(spec));
  result.splice(index < 0 ? result.length : index, 0, row);
  return result;
}

export function warrantyText(text: string, months: number | null) {
  if (!months) return text;
  return text.replace(/\{\{warrantyMonths\}\}(\s+months\b)?/g, (_, unit) =>
    String(months) + (months === 1 && unit ? ' month' : unit || ''));
}

// Only edit Lexical text nodes, never link targets or the cached CMS document.
type Node = { text?: string; children?: Node[] };
export function warrantyContent(data: { root: Node } | null, months: number | null) {
  if (!months || !data?.root) return data;
  const visit = (node: Node): Node => ({
    ...node,
    ...(typeof node.text === 'string' && { text: warrantyText(node.text, months) }),
    ...(node.children && { children: node.children.map(visit) }),
  });
  return { ...data, root: visit(data.root) };
}
