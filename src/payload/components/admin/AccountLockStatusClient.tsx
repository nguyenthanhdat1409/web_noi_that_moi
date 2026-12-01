'use client';
import React, { useEffect, useState } from 'react';

type Props = { lockUntil: string | null; lang: 'vi' | 'en' };

const HIDE_UNLOCK = '#force-unlock{display:none !important}';

const formatTime = (iso: string, lang: Props['lang']) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso));

/** Ẩn nút "Mở khóa tài khoản" khi tài khoản không bị khóa; khi bị khóa thì hiện thời điểm hết khóa. */
export function AccountLockStatusClient({ lockUntil, lang }: Props) {
  const [locked, setLocked] = useState(Boolean(lockUntil));

  useEffect(() => setLocked(Boolean(lockUntil)), [lockUntil]);

  useEffect(() => {
    if (!locked || !lockUntil) return;
    // Tự ẩn khi hết thời gian khóa.
    const ms = new Date(lockUntil).getTime() - Date.now();
    const timer = window.setTimeout(() => setLocked(false), Math.max(ms, 0));
    // Sau khi bấm mở khóa thì ẩn nút và thông báo (Payload tự hiện toast kết quả).
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.('#force-unlock')) window.setTimeout(() => setLocked(false), 600);
    };
    document.addEventListener('click', onClick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('click', onClick);
    };
  }, [locked, lockUntil]);

  if (!locked || !lockUntil) return <style>{HIDE_UNLOCK}</style>;

  return (
    <div className="lf-lock-status" role="status">
      <span className="lf-lock-status__dot" aria-hidden />
      {lang === 'en'
        ? `Account locked until ${formatTime(lockUntil, lang)} (too many failed sign-ins).`
        : `Tài khoản đang bị khóa đến ${formatTime(lockUntil, lang)} do đăng nhập sai quá số lần cho phép.`}
    </div>
  );
}
