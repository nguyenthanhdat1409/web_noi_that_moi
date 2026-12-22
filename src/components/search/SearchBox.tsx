'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import CmsImage from '@/components/CmsImage';
import Icon from '@/components/Icon';
import { statusShortText } from '@/lib/i18n/dict';
import { useLocale, useLocalizedHref, useT } from '@/components/i18n/LocaleProvider';
import { useSuggest } from './useSuggest';

type Option = { key: string; href: string; label: string; sub?: string; img?: string; kind: 'category' | 'product' | 'all' };

/**
 * Ô tìm kiếm có gợi ý tức thì (combobox ARIA, phím ↑ ↓ Enter Esc).
 * variant "header": icon mở ô tìm kiếm thả xuống; "drawer": ô luôn hiện trong menu mobile.
 */
export default function SearchBox({ variant = 'header', onNavigate }: { variant?: 'header' | 'drawer'; onNavigate?: () => void }) {
  const locale = useLocale();
  const t = useT().search;
  const tc = useT().common;
  const router = useRouter();
  const href = useLocalizedHref();
  const id = useId();
  const [open, setOpen] = useState(variant === 'drawer');
  const [q, setQ] = useState('');
  const [active, setActive] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data, status, term } = useSuggest(q);

  const options: Option[] = data
    ? [
        ...data.categories.map((c) => ({ key: `c-${c.href}`, href: c.href, label: c.title, kind: 'category' as const })),
        ...data.products.map((p) => ({
          key: `p-${p.id}`,
          href: p.href,
          label: p.name,
          sub: [p.code, p.soldOut ? tc.soldOut : statusShortText(p.status, locale), p.price || tc.contactPrice].filter(Boolean).join(' · '),
          img: p.img,
          kind: 'product' as const,
        })),
        { key: 'all', href: `/tim-kiem?q=${encodeURIComponent(term)}`, label: t.seeAll(term), kind: 'all' as const },
      ]
    : [];
  const showList = open && term.length >= 2 && (options.length > 0 || status !== 'idle');

  useEffect(() => setActive(-1), [data]);
  useEffect(() => {
    if (variant !== 'header' || !open) return;
    inputRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, variant]);

  const go = (to: string) => {
    router.push(href(to));
    setQ('');
    if (variant === 'header') setOpen(false);
    onNavigate?.();
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && options.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % options.length);
    } else if (e.key === 'ArrowUp' && options.length) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
    } else if (e.key === 'Escape') {
      if (q) setQ('');
      else if (variant === 'header') setOpen(false);
    } else if (e.key === 'Enter' && active >= 0 && options[active]) {
      e.preventDefault();
      go(options[active].href);
    }
  };

  const listId = `${id}-list`;
  const form = (
    <form
      role="search"
      className={variant === 'drawer' ? 'drawer-search' : 'hsearch-form'}
      onSubmit={(e) => {
        e.preventDefault();
        if (term) go(`/tim-kiem?q=${encodeURIComponent(term)}`);
      }}
    >
      <Icon name="search" size={18} />
      <label className="sr-only" htmlFor={`${id}-input`}>{t.label}</label>
      <input
        ref={inputRef}
        id={`${id}-input`}
        type="search"
        name="q"
        autoComplete="off"
        placeholder={t.placeholder}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-opt-${active}` : undefined}
      />
      {q && (
        <button type="button" className="icon-btn sm" aria-label={t.clear} onClick={() => { setQ(''); inputRef.current?.focus(); }}>
          <Icon name="close" size={14} stroke={2} />
        </button>
      )}
    </form>
  );

  const list = showList && (
    <div className={`hsearch-pop${variant === 'drawer' ? ' in-drawer' : ''}`}>
      {status === 'loading' && !data && <p className="hsearch-note muted small" role="status">{tc.loading}</p>}
      {status === 'error' && <p className="hsearch-note form-error small" role="alert">{t.error}</p>}
      {data && !data.products.length && !data.categories.length && <p className="hsearch-note muted small" role="status">{t.noResults(term)}</p>}
      <ul id={listId} role="listbox" aria-label={t.label} className="hsearch-list">
        {options.map((o, i) => {
          const firstOfKind = i === 0 || options[i - 1].kind !== o.kind;
          return (
            <li key={o.key} role="presentation">
              {firstOfKind && o.kind !== 'all' && <p className="hsearch-group xsmall muted" aria-hidden="true">{o.kind === 'category' ? t.categories : t.products}</p>}
              <a
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                href={href(o.href)}
                className={`hsearch-opt hsearch-${o.kind}${i === active ? ' is-active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={(e) => {
                  e.preventDefault();
                  go(o.href);
                }}
              >
                {o.kind === 'product' && (
                  <span className="hsearch-img">{o.img ? <CmsImage src={o.img} alt="" sizes="48px" /> : null}</span>
                )}
                <span className="hsearch-text">
                  <span className="hsearch-label">{o.label}</span>
                  {o.sub && <span className="xsmall muted">{o.sub}</span>}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );

  if (variant === 'drawer') {
    return (
      <div className="hsearch hsearch-drawer">
        {form}
        {list}
      </div>
    );
  }
  return (
    <div ref={wrapRef} className="hsearch">
      <button type="button" className="icon-btn" aria-label={t.open} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="search" />
      </button>
      {open && (
        <div className="hsearch-panel">
          {form}
          {list}
          {!showList && <p className="hsearch-note muted xsmall">{t.hint}</p>}
        </div>
      )}
    </div>
  );
}
