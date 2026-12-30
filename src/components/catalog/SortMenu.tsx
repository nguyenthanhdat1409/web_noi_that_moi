'use client';
// Dropdown dùng chung: "Sắp xếp" (bug sheet STT 23) và ô "Ngày" khi đặt lịch. Thay <select> mặc định của trình duyệt bằng nút + danh sách nổi.
// Bàn phím: Enter / Space / ↓ mở, ↑ ↓ Home End di chuyển, Enter chọn, Esc / Tab đóng. Bấm ra ngoài → đóng.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import Icon from '../Icon';

type Props<K extends string> = {
  label: string;
  value: K;
  options: readonly K[];
  labels: Record<K, string>;
  onChange: (v: K) => void;
  /** Mục hiện mờ, không chọn được. */
  isDisabled?: (v: K) => boolean;
  disabled?: boolean;
  className?: string;
};

export default function SortMenu<K extends string>({ label, value, options, labels, onChange, isDisabled, disabled, className }: Props<K>) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(() => Math.max(0, options.indexOf(value)));
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    listRef.current?.focus();
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // Danh sách dài (30 ngày): mục đang chọn luôn nằm trong khung cuộn.
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    setActive(Math.max(0, options.indexOf(value)));
    setOpen(true);
  };
  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) btnRef.current?.focus();
  };
  const choose = (i: number) => {
    const v = options[i];
    if (isDisabled?.(v)) return;
    close();
    if (v !== value) onChange(v);
  };

  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      show();
    }
  };
  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(last, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(last); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') close(false);
  };

  return (
    <div className={`sortm${open ? ' is-open' : ''}${className ? ` ${className}` : ''}`} ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className="sortm-btn"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => (open ? close() : show())}
        onKeyDown={onButtonKey}
      >
        <span className="sr-only">{label}: </span>
        <span className="sortm-value">{labels[value]}</span>
        <Icon name="down" size={14} stroke={2} />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          className="sortm-list"
          role="listbox"
          tabIndex={-1}
          data-lenis-prevent
          aria-label={label}
          aria-activedescendant={`${id}-${active}`}
          onKeyDown={onListKey}
        >
          {options.map((o, i) => (
            <li
              key={o}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o === value}
              aria-disabled={isDisabled?.(o) || undefined}
              className={`sortm-opt${i === active ? ' is-active' : ''}`}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(i)}
            >
              <span>{labels[o]}</span>
              {o === value && <Icon name="check" size={16} stroke={2} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
