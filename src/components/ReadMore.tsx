'use client';
// Đoạn văn dài: hiện tối đa N dòng (line-clamp) + nút "Đọc thêm" xổ phần còn lại (aria-expanded).
// Toàn bộ chữ vẫn nằm trong HTML (SEO, trình đọc màn hình). Nút chỉ hiện khi chữ thật sự dài hơn N dòng.
// Bug sheet STT 47 (giới thiệu phong cách, 3 dòng) / STT 50 (câu chuyện "Về chúng tôi", 5 dòng trên điện thoại).
import { useEffect, useId, useRef, useState } from 'react';
import { useLocale } from './i18n/LocaleProvider';

const LABEL = { vi: { more: 'Đọc thêm', less: 'Thu gọn' }, en: { more: 'Read more', less: 'Show less' } };

export default function ReadMore({ children, lines = 3, className = '', mobileOnly = false }: { children: React.ReactNode; lines?: number; className?: string; /** Chỉ thu gọn trên điện thoại (< 768px). */ mobileOnly?: boolean }) {
  const l = LABEL[useLocale()];
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const check = () => { if (!open) setLong(el.scrollHeight > el.clientHeight + 2); };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  return (
    <div className={`readmore${mobileOnly ? ' readmore-m' : ''}${open ? ' is-open' : ''} ${className}`} style={{ '--rm-lines': lines } as React.CSSProperties}>
      <div ref={ref} id={id} className="readmore-body">{children}</div>
      {(long || open) && (
        <button type="button" className="readmore-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? l.less : l.more}
        </button>
      )}
    </div>
  );
}
