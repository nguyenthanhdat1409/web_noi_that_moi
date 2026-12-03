'use client';
import React from 'react';
import { Icon } from './icons';

/** Đường dẫn trang hướng dẫn sử dụng (src/app/(frontend)/[lang]/wiki – chỉ nhân viên đã đăng nhập xem được). */
export const WIKI_URL = '/wiki';

// Mục "Hướng dẫn sử dụng" cuối menu trái (admin.components.afterNavLinks) – mở /wiki ở tab mới để không rời admin.
export function NavWikiLink() {
  return (
    <div className="lf-nav-home lf-nav-wiki">
      <a className="nav__link lf-nav-home__link" href={WIKI_URL} target="_blank" rel="noopener" title="Mở hướng dẫn sử dụng (tab mới)">
        <Icon name="book" size={18} />
        <span className="nav__link-label">Hướng dẫn sử dụng</span>
        <Icon name="external" size={14} className="lf-nav-wiki__ext" />
      </a>
    </div>
  );
}

export default NavWikiLink;
