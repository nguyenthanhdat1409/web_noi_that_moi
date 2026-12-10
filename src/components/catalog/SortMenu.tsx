'use client';
// Dropdown "Sắp xếp" (bug sheet STT 23): thay <select> mặc định của trình duyệt bằng nút + danh sách nổi.
// Bàn phím: Enter / Space / ↓ mở, ↑ ↓ Home End di chuyển, Enter chọn, Esc / Tab đóng. Bấm ra ngoài → đóng.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import Icon from '../Icon';

type Props<K extends string> = {
  label: string;
  value: K;
  options: readonly K[];
  labels: Record<K, string>;
  onChange: (v: K) => void;
};

export default function SortMenu<K extends string>({ label, value, options, labels, onChange }: Props<K>) {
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
    <div className={`sortm${open ? ' is-open' : ''}`} ref={rootRef}>
      <button
        ref={btnRef}
        type="button"
        className="sortm-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => (open ? close() : show())}
        onKeyDown={onButtonKey}
      >
        <span className="sortm-label">{label}:</span>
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
