'use client';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import './ProductDetail.css';
import { statusText } from '@/lib/i18n/dict';
import { STATUS_TONE, displayPrice, isRemote, isSoldOut, vnd, type ProductDetailView, type ProductImage } from '@/lib/product';
import { useLocale, useT } from './i18n/LocaleProvider';
import WishlistHeart from './wishlist/WishlistHeart';
import { useBooking, useBookingProduct } from './Booking';
import AddToCart from './cart/AddToCart';
import { canBuyDirect, priceMode } from '@/lib/priceMode';
import Link from './i18n/Link';
// import ProductQuote from './ProductQuote'; // form báo giá: tạm tắt, xem quoteAction
import ProductSpecs, { type Spec } from './ProductSpecs';
import styles from './ProductOffer.module.css';
import CmsImage, { CameraGlyph } from './CmsImage';
import Icon from './Icon';

type Dim = 'size' | 'color' | 'material' | 'code';
const DIMS: { key: Dim }[] = [{ key: 'size' }, { key: 'color' }, { key: 'material' }];

type ContactSite = { zalo: string; phone: string; phoneDisplay: string };

export default function ProductDetail({ p, site, specs = [], children }: { p: ProductDetailView; site: ContactSite; specs?: Spec[]; children?: React.ReactNode }) {
  const { open } = useBooking();
  const locale = useLocale();
  const t = useT();
  const tp = t.product;
  const direct = canBuyDirect(p);
  const custom = p.availability === 'made-to-order';
  // "Nhận báo giá" và "Đặt làm theo yêu cầu" đều mở thẳng Zalo của showroom.
  // Form báo giá (ProductQuote) tạm tắt. Bật lại: bỏ comment import, dòng state, nút dưới đây và <ProductQuote> cuối trang.
  // const [quoting, setQuoting] = useState(false);
  // custom ? <button type="button" className={className} onClick={() => setQuoting(true)}>{tp.customOrder}</button> : ...
  const quoteAction = (className: string) => (
    <a className={className} href={site.zalo} target="_blank" rel="noopener">{custom ? tp.customOrder : tp.quote}</a>
  );
  const [vi, setVi] = useState(() => {
    if (!p.variants.length || (direct && priceMode(p) === 'range' && p.variants.length > 1 && !isSoldOut(p))) return -1;
    return Math.max(0, p.variants.findIndex((v) => !isSoldOut(p, v)));
  });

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
  const bookingName = [p.name, code].filter(Boolean).join(' – ');
  useBookingProduct(bookingName, p.id, variant?.code);
  const { price, was, now } = displayPrice(p, variant);
  const soldOut = isSoldOut(p, variant);
  const needsChoice = direct && p.variants.length > 0 && !variant;
  const leadTime = specs.find((s) => /thời gian đặt làm|lead time/i.test(s.label))?.value;
  const duration = locale === 'en' && leadTime && /ngày|tuần/.test(leadTime)
    ? leadTime.match(/^[0-9–— -]+(ngày|tuần)/)?.[0].replace('ngày', 'days').replace('tuần', 'weeks')
    : leadTime;
  const dims = DIMS.map(({ key }) => ({
    key, label: key === 'code' ? t.common.code : tp[key],
    values: [...new Set(p.variants.map((v) => v[key]).filter((x): x is string => !!x))],
  })).filter((d) => d.values.length > 0);
  if (new Set(p.variants.map((v) => JSON.stringify(DIMS.map(({ key }) => v[key])))).size < p.variants.length) {
    dims.push({ key: 'code', label: t.common.code, values: p.variants.map((v) => v.code) });
  }

  const choose = (dim: Dim, value: string) => {
    const cur = variant;
    let best = -1;
    let bestScore = -1;
    p.variants.forEach((v, i) => {
      if (v[dim] !== value) return;
      const score = DIMS.filter((d) => d.key !== dim && cur && v[d.key] === cur[d.key]).length * 2 + (isSoldOut(p, v) ? 0 : 1);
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

  const [viewing, setViewing] = useState(false);
  const [pastActions, setPastActions] = useState(false);
  const actions = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!actions.current || typeof IntersectionObserver === 'undefined') return;
    // Wait for the entire group, including Zalo, to leave through the top.
    const observer = new IntersectionObserver(([entry]) => {
      setPastActions(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(actions.current);
    return () => observer.disconnect();
  }, []);

  const main = images[ii];
  const step = (d: number) => setIi((i) => (i + d + images.length) % images.length);

  return (
    <>
    <div className="pd">
      <div className="pd-gallery">
        <div className="pd-main">
          {main ? (
            <button type="button" className="pd-enlarge" aria-haspopup="dialog" onClick={() => setViewing(true)}
              aria-label={`${locale === 'en' ? 'Enlarge image' : 'Phóng to ảnh'} – ${main.alt || p.name}`}>
              {/* Bound the inline 1x/2x requests. Remote assets bypass the optimizer. */}
              <Image key={main.src} src={isRemote(main.src) ? main.thumb : main.src} alt={main.alt}
                width={540} height={540} priority unoptimized={isRemote(main.src)} />
              <span aria-hidden="true"><Icon name="search" size={18} /></span>
            </button>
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
        {viewing && main && (
          <ProductLightbox image={main} index={ii} count={images.length} step={step} close={() => setViewing(false)} />
        )}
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
          <span className={`tag ${soldOut ? 'tag-out' : STATUS_TONE[p.status]}`} aria-live="polite">
            {soldOut ? t.common.soldOut : statusText(p.status, locale)}
          </span>
          <span className="muted small">{t.common.code} <b className="pd-code">{code}</b></span>
        </div>
        <div className="pd-title-row">
          <h1 className="h2 pd-title">{p.name}</h1>
          <WishlistHeart id={p.id} name={p.name} className="pd-heart" />
        </div>
        {p.material && <p className="muted pd-material">{variant?.material || p.material}</p>}

        <div className="pd-price" aria-live="polite">
          {price ? (
            <>
              <b>{price}</b>
              {was !== undefined && <s className="price-old">{vnd(was)}</s>}
              {was !== undefined && now !== undefined && <span className="tag tag-terra pd-sale">-{Math.round((1 - now / was) * 100)}%</span>}
            </>
          ) : (
            <b>{t.common.contactPrice}</b>
          )}
        </div>

        {dims.length > 0 && <div id="pd-options" className={styles.options} tabIndex={-1}>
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
        </div>}
        {p.shortDescription && <p className="pd-short">{p.shortDescription}</p>}
        {locale === 'en' && !p.shortDescription && !children && (
          <p className="pd-short small muted">The English description is not available yet.</p>
        )}

        <div className="pd-actions" ref={actions}>
          {custom && (
            <p className={`small ${styles.policy}`}>
              {tp.deposit} {tp.leadTime}: {duration || tp.defaultTime}{' '}
              <Link href="/chinh-sach/thanh-toan">{tp.policy}</Link>
            </p>
          )}
          {direct ? (
            <AddToCart p={p} variant={variant} image={(variant?.image ?? images[0])?.thumb} />
          ) : (
            quoteAction('btn btn-primary btn-square')
          )}
          <button type="button" className="btn btn-ghost btn-square" onClick={() => open(bookingName, { name: bookingName, productId: p.id, variantCode: variant?.code })}>
            {tp.bookVisit}
          </button>
          <div className="pd-actions-row">
            <a className="btn btn-ghost btn-sm" href={site.zalo} target="_blank" rel="noopener">{t.fab.zalo}</a>
            <a className="btn btn-ghost btn-sm" href={`tel:${site.phone}`}><Icon name="phone" size={16} /> {site.phoneDisplay}</a>
          </div>
        </div>

        {pastActions && <div className="pd-mbar">
          <div className="pd-selection small">
            <b>{price || t.common.contactPrice}</b>
            {variant?.size && <span>{tp.size}: {variant.size}</span>}
          </div>
          {!direct ? (
            quoteAction(`btn btn-primary pd-mbar-add ${styles.sticky}`)
          ) : soldOut ? (
            <button type="button" className="btn btn-primary pd-mbar-add" disabled>{t.common.soldOut}</button>
          ) : needsChoice ? (
            <a href="#pd-options" className="btn btn-primary pd-mbar-add">{tp.choose}</a>
          ) : (
            <AddToCart p={p} variant={variant} image={(variant?.image ?? images[0])?.thumb} compact />
          )}
          <a className="btn btn-ghost pd-mbar-zalo" href={site.zalo} target="_blank" rel="noopener"><span className="mnav-zalo" aria-hidden="true">Z</span> {t.fab.zalo}</a>
        </div>}

        <ul className="pd-perks small">
          {tp.perks.map((perk) => <li key={perk}><Icon name="check" size={16} /> {perk}</li>)}
        </ul>
      </div>
    </div>
    {/* {quoting && <ProductQuote p={p} variant={variant} phoneDisplay={site.phoneDisplay} onClose={() => setQuoting(false)} />} */}
    <ProductSpecs p={p} variant={variant} specs={specs}>{children}</ProductSpecs>
    </>
  );
}

function ProductLightbox({ image, index, count, step, close }: {
  image: ProductImage; index: number; count: number; step: (delta: number) => void; close: () => void;
}) {
  const t = useT();
  const en = useLocale() === 'en';
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const zoomLabel = zoomed ? (en ? 'Zoom out' : 'Thu nhỏ') : (en ? 'Zoom in' : 'Phóng to');

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    const el = stage.current!;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  }, [zoomed, index]);

  function navigate(delta: number) {
    if (count < 2) return;
    drag.current = null;
    setZoomed(false);
    step(delta);
  }

  return (
    <dialog className="pd-viewer" ref={dialog} data-lenis-prevent aria-label={t.product.viewImage(index + 1)}
      onCancel={(event) => { event.preventDefault(); close(); }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          navigate(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      <div className="pd-viewer-tools">
        <span aria-live="polite">{index + 1} / {count}</span>
        <button type="button" aria-label={zoomLabel} onClick={() => setZoomed(!zoomed)}>{zoomed ? '−' : '+'}</button>
        <button type="button" aria-label={t.common.close} onClick={close}><Icon name="close" /></button>
      </div>
      <div ref={stage} className="pd-viewer-stage" data-zoomed={zoomed}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          const el = event.currentTarget;
          el.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, left: el.scrollLeft, top: el.scrollTop };
        }}
        onPointerMove={(event) => {
          if (!event.isPrimary || !zoomed || !drag.current) return;
          event.currentTarget.scrollLeft = drag.current.left + drag.current.x - event.clientX;
          event.currentTarget.scrollTop = drag.current.top + drag.current.y - event.clientY;
        }}
        onPointerCancel={() => { drag.current = null; }}
        onPointerUp={(event) => {
          if (!event.isPrimary || !drag.current) return;
          const dx = event.clientX - drag.current.x;
          const dy = event.clientY - drag.current.y;
          drag.current = null;
          if (Math.hypot(dx, dy) < 8) setZoomed(!zoomed);
          else if (!zoomed && Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) navigate(dx < 0 ? 1 : -1);
        }}>
        <Image key={image.src} src={image.src} alt={image.alt} width={1600} height={1600} unoptimized loading="eager" draggable={false} />
      </div>
      {count > 1 && <>
        <button type="button" className="pd-viewer-prev" aria-label={t.product.prevImage} onClick={() => navigate(-1)}><Icon name="left" /></button>
        <button type="button" className="pd-viewer-next" aria-label={t.product.nextImage} onClick={() => navigate(1)}><Icon name="right" /></button>
      </>}
    </dialog>
  );
}
