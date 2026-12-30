'use client';
import Link from '@/components/i18n/Link';
import type { CatalogCard } from '@/lib/catalog/card';
import './ProductGrid.css';
import { statusShortText } from '@/lib/i18n/dict';
import { STATUS_TONE, type CardProduct } from '@/lib/product';
import { useEffect, useState } from 'react';
import { productPhotos } from './ProductCardImages';
import { safeImageUrl, type SlotImage } from '@/lib/roomImages';
import ImageSlot from './ImageSlot';
import styles from './ProductCard.module.css';
import { useLocale, useT } from './i18n/LocaleProvider';
import QuickAdd from './cart/QuickAdd';
import WishlistHeart from './wishlist/WishlistHeart';

/** Giá trên thẻ: giá bán hoặc khoảng giá, giá gốc gạch ngang; không có giá → "Liên hệ". */
export function CardPrice({ p }: { p: CardProduct }) {
  const t = useT().common;
  if (!p.price) return <b className="price-contact">{t.contactPrice}</b>;
  return (
    <span className="price">
      <b>{p.price}</b>
      {p.oldPrice && <s className="price-old muted xsmall">{p.oldPrice}</s>}
      {p.discount && <span className="price-off">-{p.discount}%</span>}
    </span>
  );
}

function ProductPhoto({ p, priority, sizes, requested, noHoverPhoto }: {
  p: CardProduct; priority?: boolean; sizes: string; requested: boolean; noHoverPhoto?: boolean;
}) {
  const primary = safeImageUrl(p.img);
  const [failed, setFailed] = useState(false);
  const [photos, setPhotos] = useState<SlotImage[]>([]);
  const recover = failed || !primary;
  const needsGallery = requested || recover;
  useEffect(() => {
    if (!needsGallery) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    productPhotos(p.id, controller.signal).then(items => {
      if (!controller.signal.aborted) setPhotos(items);
      clearTimeout(timeout);
    });
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [p.id, needsGallery]);

  const alternatives = photos.filter(item => item.src !== primary && item.original !== primary);
  const backup = photos.flatMap(item => [item.src, item.original]).filter(url => url && url !== primary);
  const hover = noHoverPhoto ? undefined : alternatives.find(item => !recover || (item.src !== backup[0] && item.original !== backup[0]));
  return (
    <Link href={p.href} className={`pcell-img ${styles.photo}`} tabIndex={-1} aria-hidden="true">
      {recover ? (
        <ImageSlot src={backup[0]} fallback={backup.slice(1)} alt={p.name} sizes={sizes} />
      ) : (
        <ImageSlot src={primary} alt={p.alt || p.name} sizes={sizes} priority={priority} position={p.imgPos}
          onExhausted={() => setFailed(true)} />
      )}
      {hover && (
        <span className={styles.secondary}>
          <ImageSlot src={hover.src} fallback={[hover.original]} alt="" sizes={sizes} position={hover.position} overlay />
        </span>
      )}
    </Link>
  );
}

/**
 * Ô sản phẩm trong lưới .pgrid (trang chủ, trang phòng, danh mục, phong cách, liên quan, yêu thích) – MỘT component chung.
 * Bug sheet STT 46 / 47: cả thẻ là một link (link tên phủ toàn thẻ), nhãn trạng thái ngắn 1 dòng, "-N%" cạnh giá gạch,
 * giỏ hàng là icon nhỏ (≥ 44px) cạnh giá CHỈ khi sản phẩm không có tuỳ chọn, tên 2 dòng, mã · chất liệu 1 dòng,
 * dòng kích thước "R × S × C cm" nếu có số đo.
 */
export default function ProductCell({
  p,
  priority,
  sizes = '(max-width: 760px) 50vw, (max-width: 1280px) 25vw, 300px',
  ariaLabel,
  hideNewTag,
  hideTag,
  noHoverPhoto,
}: {
  p: CatalogCard;
  priority?: boolean;
  /** Thuộc tính sizes của ảnh (carousel "Sản phẩm mới" trên điện thoại: thẻ rộng ~88vw). */
  sizes?: string;
  /** Nhãn cho trình đọc màn hình, vd. "Bàn console chân tiện, 1 trên 8" trong carousel. */
  ariaLabel?: string;
  /** Khối "Sản phẩm mới": mọi món đều "Mới về" → không lặp nhãn trên từng thẻ (bug sheet STT 37). */
  hideNewTag?: boolean;
  /** Không hiện nhãn trạng thái (khối "Sản phẩm đã xem gần đây" – bug sheet STT 44). */
  hideTag?: boolean;
  /** Rê chuột không đổi sang ảnh thứ hai (khối "Sản phẩm mới" ở trang chủ). */
  noHoverPhoto?: boolean;
}) {
  const locale = useLocale();
  const t = useT();
  const [requested, setRequested] = useState(false);
  const fromCms = /^\d+$/.test(p.id);
  const soldOut = 'soldOut' in p && !!p.soldOut;
  return (
    <article onPointerEnter={event => {
      if (event.pointerType === 'mouse' && fromCms && !noHoverPhoto) setRequested(true);
    }} className={`pcell card ${styles.card}${soldOut ? ' pcell-soldout' : ''}`} aria-label={ariaLabel}>
      <div className="pcell-top">
        {soldOut ? (
          <span className="tag tag-out">{t.common.soldOut}</span>
        ) : hideTag || (hideNewTag && p.status === 'Mới về') ? (
          <span />
        ) : (
          <span className={`tag ${STATUS_TONE[p.status] ?? 'tag-jade'}`}>{statusShortText(p.status, locale)}</span>
        )}
        {fromCms && <WishlistHeart id={p.id} name={p.name} />}
      </div>
      <ProductPhoto key={`${p.id}-${p.img}`} p={p} sizes={sizes} priority={priority} requested={requested} noHoverPhoto={noHoverPhoto} />
      {/* Tên tối đa 2 dòng, mã · chất liệu 1 dòng (dài thì "…", rê chuột xem đủ) → các thẻ cùng hàng thẳng hàng. */}
      <h3 className="pcell-name" title={p.name}>
        <Link href={p.href} className="card-title">{p.name}</Link>
      </h3>
      <p className="muted small pcell-meta" title={[p.code, p.material].filter(Boolean).join(' · ')}>{[p.code, p.material].filter(Boolean).join(' · ')}</p>
      {'dims' in p && p.dims && <p className="muted small pcell-dims">{p.dims}</p>}
      {p.shortDescription && <p className="muted pcell-summary">{p.shortDescription}</p>}
      <div className="pcell-foot">
        <CardPrice p={p} />
        {/* Chỉ sản phẩm từ CMS (id số), có giá, KHÔNG có tuỳ chọn mới thêm giỏ ngay; có tuỳ chọn → bấm thẻ để chọn. */}
        {p.price && fromCms && 'canBuyDirect' in p && p.canBuyDirect && !soldOut && !('hasOptions' in p && p.hasOptions) && <QuickAdd productId={p.id} name={p.name} />}
      </div>
      {soldOut && fromCms && <p className="pcell-soldnote xsmall muted">{t.common.soldOutNote}</p>}
    </article>
  );
}
