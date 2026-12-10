'use client';
// Hai cột link của footer (bug sheet STT 46 B3): điện thoại (< 768px) là accordion thu gọn mặc định –
// <button aria-expanded>, vùng bấm ≥ 48px, mở nhóm này thì đóng nhóm kia, chuyển động ~200ms (tắt khi reduced-motion).
// Máy tính / tablet: cột link bình thường (luôn mở, CSS ẩn nút).
import { useId, useState } from 'react';
import Link from '@/components/i18n/Link';
import type { FooterColumn } from '@/data/site';
import Icon from './Icon';

export default function FooterNav({ columns }: { columns: FooterColumn[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  return (
    <>
      {columns.map((c, i) => {
        const isOpen = open === i;
        const pid = `${id}-p${i}`;
        return (
          <nav key={c.title} className={`footer-col${isOpen ? ' is-open' : ''}`} aria-label={c.ariaLabel ?? c.title}>
            <p className="footer-h footer-h-desk">{c.title}</p>
            <button type="button" className="footer-acc" aria-expanded={isOpen} aria-controls={pid} onClick={() => setOpen(isOpen ? null : i)}>
              <span>{c.title}</span>
              <Icon name="down" size={18} stroke={1.8} />
            </button>
            <div id={pid} className="footer-col-panel">
              <div className="footer-col-links">
                {c.links.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
              </div>
            </div>
          </nav>
        );
      })}
    </>
  );
}
