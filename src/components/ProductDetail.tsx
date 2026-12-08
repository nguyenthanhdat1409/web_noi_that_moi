'use client';
import { useMemo, useState } from 'react';
import { statusText } from '@/lib/i18n/dict';
import { STATUS_TONE, variantPriceParts, vnd, type ProductDetailView, type ProductImage } from '@/lib/product';
import { useLocale, useT } from './i18n/LocaleProvider';
import WishlistHeart from './wishlist/WishlistHeart';
import { useBooking } from './Booking';
import AddToCart from './cart/AddToCart';
import { maxOrderable } from '@/lib/cart/pricing';
import CmsImage, { CameraGlyph } from './CmsImage';
import Icon from './Icon';

type Dim = 'size' | 'color' | 'material';
const DIMS: { key: Dim }[] = [{ key: 'size' }, { key: 'color' }, { key: 'material' }];

type ContactSite = { zalo: string; phone: string; phoneDisplay: string };

export default function ProductDetail({ p, site }: { p: ProductDetailView; site: ContactSite }) {
  const { open } = useBooking();
  const locale = useLocale();
  const t = useT();
  const tp = t.product;
  const [vi, setVi] = useState<number>(p.variants.length ? Math.max(0, p.variants.findIndex((v) => v.inStock)) : -1);

  // Ảnh: ảnh đại diện + bộ ảnh + ảnh riêng của biến thể (không trùng).
  const images = useMemo(() => {
    const list: ProductImage[] = [...p.images];
    for (const v of p.variants) if (v.image && !list.some((x) => x.src === v.image!.src)) list.push(v.image);
    return list;
  }, [p]);
  const initialImg = (() => {
    const v = p.variants[vi];
    const idx = v?.image ? images.findIndex((x) => x.src === v.image!.src) : 0;
    return idx < 0 ? 0 : idx;
  })();
  const [ii, setIi] = useState(initialImg);

  const variant = vi >= 0 ? p.variants[vi] : undefined;
  const code = variant?.code || p.code;
  const { now, was } = variantPriceParts(p, variant);
  // Thanh đáy điện thoại: mua ngay được → "Thêm vào giỏ"; còn lại (liên hệ giá, chưa chọn biến thể, hết hàng) → "Đặt lịch xem".
  const canBuyNow = now !== undefined && (!p.variants.length || !!variant) && maxOrderable({ stock: p.stock }, variant ? { inStock: variant.inStock, stock: variant.stock } : null) > 0;

  const dims = DIMS.map((d) => ({ ...d, label: tp[d.key], values: [...new Set(p.variants.map((v) => v[d.key]).filter((x): x is string => !!x))] })).filter((d) => d.values.length > 0);

  const choose = (dim: Dim, value: string) => {
    const cur = variant;
    let best = -1;
    let bestScore = -1;
    p.variants.forEach((v, i) => {
      if (v[dim] !== value) return;
      const score = DIMS.filter((d) => d.key !== dim && cur && v[d.key] === cur[d.key]).length * 2 + (v.inStock ? 1 : 0);
      if (score > bestScore) { best = i; bestScore = score; }
    });
    if (best < 0) return;
    setVi(best);
    const img = p.variants[best].image;
    if (img) {
      const idx = images.findIndex((x) => x.src === img.src);
      if (idx >= 0) setIi(idx);
    }
  };

  const main = images[ii];
  const step = (d: number) => setIi((i) => (i + d + images.length) % images.length);

  return (
    <div className="pd">
      <div className="pd-gallery">
        <div className="pd-main">
          {main ? (
            <CmsImage key={main.src} src={main.src} alt={main.alt} sizes="(max-width: 900px) 100vw, 640px" priority />
          ) : (
            <span className="pd-main-empty"><CameraGlyph size={40} /></span>
          )}
          {images.length > 1 && (
            <>
              <button type="button" className="pd-nav pd-nav-prev" onClick={() => step(-1)} aria-label={tp.prevImage}><Icon name="left" size={18} stroke={2} /></button>
              <button type="button" className="pd-nav pd-nav-next" onClick={() => step(1)} aria-label={tp.nextImage}><Icon name="right" size={18} stroke={2} /></button>
              <span className="pd-count xsmall">{ii + 1} / {images.length}</span>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className="pd-thumbs" role="list">
            {images.map((im, i) => (
              <button
                key={im.src}
                type="button"
                role="listitem"
                className="pd-thumb"
                aria-current={i === ii}
                aria-label={tp.viewImage(i + 1)}
                onClick={() => setIi(i)}
              >
                <CmsImage src={im.thumb} alt="" sizes="84px" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="pd-info">
        <div className="pd-meta">
          <span className={`tag ${STATUS_TONE[p.status]}`}>{statusText(p.status, locale)}</span>
          <span className="muted small">{t.common.code} <b className="pd-code">{code}</b></span>
        </div>
        <div className="pd-title-row">
          <h1 className="h2 pd-title">{p.name}</h1>
          <WishlistHeart id={p.id} name={p.name} className="pd-heart" />
        </div>
        {p.material && <p className="muted pd-material">{variant?.material || p.material}</p>}

        <div className="pd-price" aria-live="polite">
          {now !== undefined ? (
            <>
              <b>{vnd(now)}</b>
              {was !== undefined && <s className="price-old">{vnd(was)}</s>}
              {was !== undefined && <span className="tag tag-terra pd-sale">-{Math.round((1 - now / was) * 100)}%</span>}
            </>
          ) : (
            <b>{t.common.contactPrice}</b>
          )}
        </div>

        {dims.map((d) => (
          <div key={d.key} className="pd-opt">
            <p className="pd-opt-label small">
              {d.label}{variant?.[d.key] ? <>: <b>{variant[d.key]}</b></> : null}
            </p>
            <div className="chips" role="group" aria-label={d.label}>
              {d.values.map((val) => (
                <button key={val} type="button" className="chip chip-sm" aria-pressed={variant?.[d.key] === val} onClick={() => choose(d.key, val)}>
                  {val}
                </button>
              ))}
            </div>
          </div>
        ))}

        {p.shortDescription && <p className="pd-short">{p.shortDescription}</p>}

        <div className="pd-actions">
          <AddToCart p={p} variant={variant} image={(variant?.image ?? images[0])?.thumb} />
          <button type="button" className={`btn ${now !== undefined ? 'btn-ghost' : 'btn-primary'} btn-square`} onClick={() => open(`${p.name} – ${code}`)}>
            {tp.bookVisit}
          </button>
          <div className="pd-actions-row">
            <a className="btn btn-ghost btn-sm" href={site.zalo} target="_blank" rel="noopener">{t.fab.zalo}</a>
            <a className="btn btn-ghost btn-sm" href={`tel:${site.phone}`}><Icon name="phone" size={16} /> {site.phoneDisplay}</a>
          </div>
        </div>

        {/* Điện thoại: "Thêm vào giỏ" (hoặc "Đặt lịch xem" khi liên hệ giá / hết hàng) + Zalo cố định ở đáy màn hình. */}
        <div className="pd-mbar">
          {canBuyNow ? (
            <AddToCart p={p} variant={variant} image={(variant?.image ?? images[0])?.thumb} compact />
          ) : (
            <button type="button" className="btn btn-primary pd-mbar-add" onClick={() => open(`${p.name} – ${code}`)}>{tp.bookVisit}</button>
          )}
          <a className="btn btn-ghost pd-mbar-zalo" href={site.zalo} target="_blank" rel="noopener"><span className="mnav-zalo" aria-hidden="true">Z</span> {t.fab.zalo}</a>
        </div>

        <ul className="pd-perks small">
          {tp.perks.map((perk) => <li key={perk}><Icon name="check" size={16} /> {perk}</li>)}
        </ul>
      </div>
    </div>
  );
}
