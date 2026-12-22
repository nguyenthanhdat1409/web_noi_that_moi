import type { ProductDetailView, ProductVariantView } from '@/lib/product';
import { useLocale, useT } from './i18n/LocaleProvider';
import styles from './ProductOffer.module.css';

export type Spec = { label: string; value: string };

export default function ProductSpecs({ p, variant, specs, children }: {
  p: ProductDetailView;
  variant?: ProductVariantView;
  specs: Spec[];
  children?: React.ReactNode;
}) {
  const t = useT().product;
  const en = useLocale() === 'en';
  const multipleSizes = new Set(p.variants.map((v) => v.size)).size > 1;
  const measured = variant && (variant.lengthCm || variant.widthCm || variant.heightCm);
  // Không trộn số đo chung với số đo của một cỡ, kể cả khi thiếu một chiều.
  const source = measured ? variant : multipleSizes ? undefined : p;
  const [l, w, h] = [source?.lengthCm, source?.widthCm, source?.heightCm].map((n) => n && n > 0 ? n : undefined);
  const dims = l || w || h ? [l, w, h].map((v) => v ?? '–').join(' × ') + ' cm' : undefined;
  const value = dims || variant?.size;
  const rows = value ? [
    { label: dims ? t.dimensions : t.size, value },
    ...specs.filter((r) => !/kích thước|\bsize\b|dimension/i.test(r.label)),
  ] : specs;
  if (!rows.length && !children) return null;

  return (
    <section className="pd-details">
      {rows.length > 0 && (
        <div className="pd-specs">
          <h2 className="pd-h">{t.specs}</h2>
          <table><tbody aria-live="polite">
            {rows.map((row, i) => (
              <tr key={i}><th scope="row">{row.label}</th><td>{row.value}</td></tr>
            ))}
          </tbody></table>
          {l && w && (
            <figure className={styles.diagram}>
              <svg viewBox="0 0 330 170" aria-hidden="true">
                <g stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
                  <path fill="var(--sand)" d="M38 56 110 20H250L178 56Z" />
                  <path fill="none" d="M38 56V120H178V56M178 120 250 84V20" />
                  <path fill="none" d="M38 130v8m0-4h140m0-4v8M187 129l5 8m-2-4 72-36m-3-4 5 8M262 20h8m-4 0v64m-4 0h8" />
                </g>
                <g fill="currentColor" textAnchor="middle" fontSize="13">
                  <text x="108" y="152">{en ? 'L' : 'D'} {l} cm</text>
                  <text transform="translate(236 132) rotate(-26.6)">{en ? 'W' : 'R'} {w} cm</text>
                  {h && <text transform="translate(286 52) rotate(-90)">{en ? 'H' : 'C'} {h} cm</text>}
                </g>
              </svg>
              <figcaption className="small muted">
                {en ? 'Suggested space with a 60 cm walkway on each side' : 'Diện tích gợi ý nếu chừa lối đi 60 cm mỗi bên'}{' '}
                ≈ {((l + 120) * (w + 120) / 10000).toLocaleString(en ? 'en' : 'vi', { maximumFractionDigits: 1 })} m².
              </figcaption>
            </figure>
          )}
        </div>
      )}
      {children}
    </section>
  );
}
