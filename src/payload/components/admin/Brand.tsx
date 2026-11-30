import React from 'react';

// Logo trên trang đăng nhập (admin.components.graphics.Logo).
export function BrandLogo() {
  return (
    <div className="lf-brand-logo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo.png" alt="Linh's Furniture" width={240} height={41} />
      <span className="lf-brand-logo__caption">Trang quản trị nội dung</span>
    </div>
  );
}

// Icon nhỏ ở breadcrumb (admin.components.graphics.Icon): ngôi nhà nét mảnh màu nâu gỗ trên nền beige.
export function BrandIcon() {
  return (
    <span className="lf-brand-icon" role="img" aria-label="Trang tổng quan Linh's Furniture">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9v10.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V9" />
        <path d="M9.5 21v-5.5a2.5 2.5 0 0 1 5 0V21" />
      </svg>
    </span>
  );
}

// Khối thương hiệu đầu sidebar (admin.components.beforeNav).
export function NavBrand() {
  return (
    <a className="lf-nav-brand" href="/admin" aria-label="Về trang tổng quan">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo.png" alt="Linh's Furniture" width={168} height={28} />
      <span className="lf-nav-brand__tag">Admin</span>
    </a>
  );
}

export default BrandLogo;
