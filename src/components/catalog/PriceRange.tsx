'use client';
import { useEffect, useId, useState, type ChangeEvent } from 'react';
import { useT } from '@/components/i18n/LocaleProvider';
import { formatMoneyInput, parseMoney } from '@/lib/catalog/moneyInput';

const fmt = (n: number) => new Intl.NumberFormat('vi-VN').format(n);
const STEP = 500_000;
/** Luôn bắt đầu từ 0 (không theo món rẻ nhất). */
const lo = 0;

/** Khoảng giá: thanh trượt 2 đầu + 2 ô nhập số. Gửi giá trị khi thả chuột / rời ô / Enter (không tải lại liên tục). */
export default function PriceRange({
  bounds,
  min,
  max,
  onCommit,
}: {
  bounds: { max: number };
  min?: number;
  max?: number;
  onCommit: (min: number | undefined, max: number | undefined) => void;
}) {
  const t = useT().filters;
  const id = useId();
  const hi = Math.max(Math.ceil(bounds.max / STEP) * STEP, lo + STEP);
  const [a, setA] = useState(min ?? lo);
  const [b, setB] = useState(max ?? hi);
  const [ta, setTa] = useState(min !== undefined ? fmt(min) : '');
  const [tb, setTb] = useState(max !== undefined ? fmt(max) : '');

  useEffect(() => {
    setA(min ?? lo);
    setB(max ?? hi);
    setTa(min !== undefined ? fmt(min) : '');
    setTb(max !== undefined ? fmt(max) : '');
  }, [min, max, hi]);

  const commit = (na: number, nb: number) => {
    const [x, y] = na <= nb ? [na, nb] : [nb, na];
    const next = [x > lo ? x : undefined, y < hi ? y : undefined] as const;
    if (next[0] !== min || next[1] !== max) return onCommit(...next);
    // Không đổi khoảng lọc (vd. nhập quá mức cao nhất): đưa ô nhập và thanh trượt về đúng giá trị đang lọc.
    setA(min ?? lo);
    setB(max ?? hi);
    setTa(min !== undefined ? fmt(min) : '');
    setTb(max !== undefined ? fmt(max) : '');
  };
  /** Gõ tới đâu chấm phần nghìn tới đó, thanh trượt chạy theo. */
  const typing = (setText: (v: string) => void, setValue: (v: number) => void, empty: number) => (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const { text, caret } = formatMoneyInput(el.value, el.selectionStart ?? undefined);
    setText(text);
    setValue(Math.min(hi, parseMoney(text) ?? empty));
    requestAnimationFrame(() => el === document.activeElement && el.setSelectionRange(caret, caret));
  };
  const pct = (v: number) => ((v - lo) / (hi - lo)) * 100;

  return (
    <div className="prange">
      <div className="prange-track" style={{ '--a': `${pct(Math.min(a, b))}%`, '--b': `${pct(Math.max(a, b))}%` } as React.CSSProperties}>
        <input
          type="range"
          min={lo}
          max={hi}
          step={STEP}
          value={a}
          aria-label={t.priceMin}
          aria-valuetext={`${fmt(a)}₫`}
          onChange={(e) => {
            const v = Number(e.target.value);
            setA(v);
            setTa(v > lo ? fmt(v) : '');
          }}
          onPointerUp={() => commit(a, b)}
          onKeyUp={(e) => e.key.startsWith('Arrow') && commit(a, b)}
        />
        <input
          type="range"
          min={lo}
          max={hi}
          step={STEP}
          value={b}
          aria-label={t.priceMax}
          aria-valuetext={`${fmt(b)}₫`}
          onChange={(e) => {
            const v = Number(e.target.value);
            setB(v);
            setTb(v < hi ? fmt(v) : '');
          }}
          onPointerUp={() => commit(a, b)}
          onKeyUp={(e) => e.key.startsWith('Arrow') && commit(a, b)}
        />
      </div>
      <div className="prange-inputs">
        <label htmlFor={`${id}-min`} className="sr-only">{t.priceMin}</label>
        <input
          id={`${id}-min`}
          inputMode="numeric"
          placeholder={fmt(lo)}
          value={ta}
          onChange={typing(setTa, setA, lo)}
          onBlur={() => commit(parseMoney(ta) ?? lo, parseMoney(tb) ?? hi)}
          onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
        />
        <span aria-hidden="true">–</span>
        <label htmlFor={`${id}-max`} className="sr-only">{t.priceMax}</label>
        <input
          id={`${id}-max`}
          inputMode="numeric"
          placeholder={fmt(hi)}
          value={tb}
          onChange={typing(setTb, setB, hi)}
          onBlur={() => commit(parseMoney(ta) ?? lo, parseMoney(tb) ?? hi)}
          onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
        />
        <span className="muted xsmall">{t.priceUnit}</span>
      </div>
    </div>
  );
}
