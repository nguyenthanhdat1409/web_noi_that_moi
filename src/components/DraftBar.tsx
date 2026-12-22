'use client';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { PREVIEW_PARAM } from '@/lib/draftPreviewScope';
import { useT } from './i18n/LocaleProvider';
import './DraftBar.css';

function Bar() {
  const pathname = usePathname() || '/';
  const t = useT().draft;
  const params = new URLSearchParams(useSearchParams()?.toString());
  const deadline = params.get(PREVIEW_PARAM);
  const [initial] = useState({ pathname, deadline });
  params.delete(PREVIEW_PARAM);
  const path = params.size ? `${pathname}?${params}` : pathname;
  const exit = `/api/exit-preview?path=${encodeURIComponent(path)}`;
  const left = pathname !== initial.pathname || deadline !== initial.deadline;

  useEffect(() => {
    // App Router retains the root layout across client navigation. Replace
    // the document as well so Back cannot restore a cached draft segment.
    const leave = () => window.location.replace(exit + window.location.hash);
    if (left) return leave();
    const timer = window.setTimeout(leave, Math.max(0, Number(deadline) - Date.now()));
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    const check = () => { if (Date.now() >= Number(deadline)) leave(); };
    window.addEventListener('pageshow', restore);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pageshow', restore);
      document.removeEventListener('visibilitychange', check);
    };
  }, [deadline, exit, left]);

  if (left) return null;
  return (
    <div role="status" className="draft-bar">
      <span>{t.viewing}</span>
      <a href={exit}>{t.exit}</a>
    </div>
  );
}

export default function DraftBar() {
  return <Suspense fallback={null}><Bar /></Suspense>;
}
