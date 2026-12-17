'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Icon from '@/components/Icon';
import { useLocalizedHref, useT } from '@/components/i18n/LocaleProvider';

/** Tiêu đề trang tìm kiếm + thanh tìm kiếm (gạch chân) theo từ khoá trên URL. */
export default function SearchHeading() {
  const t = useT().search;
  const router = useRouter();
  const href = useLocalizedHref();
  const q = (useSearchParams()?.get('q') ?? '').trim();
  const [value, setValue] = useState(q);
  useEffect(() => setValue(q), [q]);
  return (
    <>
      <p className="kicker accent">{t.pageTitle}</p>
      <h1 className="h2">{q ? t.resultsFor(q) : t.pageTitle}</h1>
      <form
        role="search"
        className="sp-bar"
        onSubmit={(e) => {
          e.preventDefault();
          const term = value.trim();
          if (term) router.push(href(`/tim-kiem?q=${encodeURIComponent(term)}`));
        }}
      >
        <Icon name="search" size={22} />
        <label className="sr-only" htmlFor="sp-input">{t.label}</label>
        <input id="sp-input" type="search" name="q" autoComplete="off" placeholder={t.placeholder} value={value} onChange={(e) => setValue(e.target.value)} />
        {value && (
          <button type="button" className="sp-clear" aria-label={t.clear} onClick={() => { setValue(''); document.getElementById('sp-input')?.focus(); }}>
            <Icon name="close" size={20} stroke={2} />
          </button>
        )}
      </form>
      {!q && <p className="muted plist-intro">{t.emptyQuery}</p>}
    </>
  );
}
