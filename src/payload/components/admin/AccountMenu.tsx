'use client';
import { useAuth } from '@payloadcms/ui';
import React, { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';
import { initials } from './initials';
import { useLogoutToSite } from './Logout';
import { WIKI_URL } from './NavWikiLink';

// Avatar + menu tài khoản trên header (thay cho ảnh Gravatar mặc định).
type U = { name?: string | null; email?: string | null; roles?: string[] | null };

const ROLE_LABEL: Record<string, string> = { admin: 'Quản trị viên', sale: 'Nhân viên Sale' };

export function AccountMenu() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { logout, busy } = useLogoutToSite();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  if (!user) return null;
  const u = user as U;
  const role = (u.roles ?? []).map((r) => ROLE_LABEL[r] ?? r).join(', ');

  return (
    <div className="lf-account" ref={ref}>
      <button type="button" className="lf-account__btn" aria-expanded={open} aria-label="Menu tài khoản" onClick={() => setOpen((o) => !o)}>
        <span className="lf-avatar">{initials(u.name, u.email)}</span>
        <span className="lf-account__meta">
          <strong>{u.name || u.email}</strong>
          {role ? <small>{role}</small> : null}
        </span>
        <Icon name="chevronDown" size={14} className="lf-account__chev" />
      </button>
      {open && (
        <div className="lf-dropdown lf-account__panel">
          <div className="lf-account__card">
            <span className="lf-avatar lf-avatar--lg">{initials(u.name, u.email)}</span>
            <span className="lf-dropdown__text">
              <strong>{u.name || '—'}</strong>
              <small>{u.email}</small>
            </span>
          </div>
          <a className="lf-dropdown__item" href="/admin/account" onClick={() => setOpen(false)}>
            <span className="lf-dropdown__icon">
              <Icon name="user" size={16} />
            </span>
            <span className="lf-dropdown__text">
              <strong>Tài khoản của tôi</strong>
            </span>
          </a>
          <a className="lf-dropdown__item" href={WIKI_URL} target="_blank" rel="noopener" onClick={() => setOpen(false)}>
            <span className="lf-dropdown__icon">
              <Icon name="book" size={16} />
            </span>
            <span className="lf-dropdown__text">
              <strong>Hướng dẫn sử dụng</strong>
            </span>
          </a>
          <a className="lf-dropdown__item" href="/" target="_blank" rel="noreferrer">
            <span className="lf-dropdown__icon">
              <Icon name="external" size={16} />
            </span>
            <span className="lf-dropdown__text">
              <strong>Xem website</strong>
            </span>
          </a>
          <div className="lf-dropdown__sep" />
          <button type="button" className="lf-dropdown__item lf-dropdown__item--danger lf-dropdown__item--button" onClick={logout} disabled={busy} aria-busy={busy}>
            <span className="lf-dropdown__icon">
              <Icon name="logout" size={16} />
            </span>
            <span className="lf-dropdown__text">
              <strong>{busy ? 'Đang đăng xuất…' : 'Đăng xuất'}</strong>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

export default AccountMenu;
