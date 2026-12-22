'use client';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { addProductSearch } from './productSearch';
import { Icon, type IconName } from './icons';

// Ô tìm kiếm nhanh trên header: tìm sản phẩm, đơn hàng, khách hàng qua REST API có sẵn
// (quyền truy cập do Payload kiểm tra như bình thường – Sale chỉ thấy bản ghi được giao).
type Hit = { id: string | number; title: string; sub?: string; href: string };
type Group = { key: string; label: string; icon: IconName; hits: Hit[] };

type SourceDoc = Record<string, unknown> & { id: string | number };
type Source = {
  key: string;
  label: string;
  icon: IconName;
  fields?: string[];
  map: (d: SourceDoc) => Omit<Hit, 'href' | 'id'>;
};

const vnd = (n: unknown) => (typeof n === 'number' ? new Intl.NumberFormat('vi-VN').format(n) + ' ₫' : undefined);

const SOURCES: Source[] = [
  { key: 'products', label: 'Sản phẩm', icon: 'sofa', map: (d) => ({ title: String(d.name ?? ''), sub: [d.code, vnd(d.price)].filter(Boolean).join(' · ') }) },
  {
    key: 'orders',
    label: 'Đơn hàng',
    icon: 'bag',
    fields: ['orderNumber', 'customer.name', 'customer.phone'],
    map: (d) => {
      const c = (d.customer ?? {}) as { name?: string; phone?: string };
      return { title: String(d.orderNumber ?? ''), sub: [c.name, vnd(d.total)].filter(Boolean).join(' · ') };
    },
  },
  { key: 'leads', label: 'Khách hàng', icon: 'users', fields: ['name', 'phone', 'email'], map: (d) => ({ title: String(d.name ?? ''), sub: [d.phone, d.email].filter(Boolean).join(' · ') }) },
];

function buildQuery(fields: string[] | undefined, q: string) {
  const p = new URLSearchParams({ limit: '5', depth: '0', sort: '-updatedAt' });
  if (!fields) addProductSearch(p, q);
  else fields.forEach((f, i) => p.set(`where[or][${i}][${f}][like]`, q));
  return p.toString();
}

export function HeaderSearch() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // Ctrl/⌘ + K để focus ô tìm kiếm.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setGroups([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      const results = await Promise.all(
        SOURCES.map(async (s): Promise<Group> => {
          try {
            const res = await fetch(`/api/${s.key}?${buildQuery(s.fields, term)}`, { credentials: 'include', signal: ctrl.signal });
            if (!res.ok) return { key: s.key, label: s.label, icon: s.icon, hits: [] };
            const json = (await res.json()) as { docs?: SourceDoc[] };
            const hits = (json.docs ?? []).map((d) => ({ id: d.id, href: `/admin/collections/${s.key}/${d.id}`, ...s.map(d) }));
            return { key: s.key, label: s.label, icon: s.icon, hits };
          } catch {
            return { key: s.key, label: s.label, icon: s.icon, hits: [] };
          }
        }),
      );
      if (!ctrl.signal.aborted) {
        setGroups(results.filter((g) => g.hits.length));
        setCursor(0);
        setLoading(false);
      }
    }, 250);
    return () => {
      ctrl.abort();
      clearTimeout(t);
    };
  }, [q]);

  const flat = useMemo(() => groups.flatMap((g) => g.hits), [groups]);

  const go = (href: string) => {
    setOpen(false);
    setQ('');
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, Math.max(flat.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (flat[cursor]) go(flat[cursor].href);
      else if (q.trim()) go(`/admin/collections/products?search=${encodeURIComponent(q.trim())}`);
    }
  };

  const showPanel = open && q.trim().length >= 2;
  let idx = -1;

  return (
    <div className="lf-search" ref={boxRef}>
      <label className="lf-search__field">
        <Icon name="search" size={16} />
        <input
          ref={inputRef}
          type="search"
          value={q}
          placeholder="Tìm sản phẩm, đơn hàng, khách hàng…"
          aria-label="Tìm kiếm nhanh"
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        <kbd className="lf-search__kbd">⌘K</kbd>
      </label>
      {showPanel && (
        <div className="lf-dropdown lf-search__panel" role="listbox">
          {loading && !groups.length ? <div className="lf-dropdown__empty">Đang tìm…</div> : null}
          {!loading && !groups.length ? <div className="lf-dropdown__empty">Không tìm thấy kết quả cho “{q.trim()}”.</div> : null}
          {groups.map((g) => (
            <div key={g.key} className="lf-search__group">
              <div className="lf-dropdown__label">{g.label}</div>
              {g.hits.map((h) => {
                idx += 1;
                const i = idx;
                return (
                  <a
                    key={`${g.key}-${h.id}`}
                    href={h.href}
                    role="option"
                    aria-selected={cursor === i}
                    className={`lf-dropdown__item${cursor === i ? ' is-active' : ''}`}
                    onMouseEnter={() => setCursor(i)}
                    onClick={(e) => {
                      e.preventDefault();
                      go(h.href);
                    }}
                  >
                    <span className="lf-dropdown__icon">
                      <Icon name={g.icon} size={16} />
                    </span>
                    <span className="lf-dropdown__text">
                      <strong>{h.title || '—'}</strong>
                      {h.sub ? <small>{h.sub}</small> : null}
                    </span>
                  </a>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default HeaderSearch;
