'use client';

import { useTranslation } from '@payloadcms/ui';
import { useState } from 'react';

const photos = ['g5', 'hero', 'g2'];

export function LoginIntro() {
  const { i18n } = useTranslation();
  const en = i18n.language === 'en';
  const [index, setIndex] = useState(0);
  return (
    <>
      <aside className="lf-login-photo" aria-label={en ? 'Furniture gallery' : 'Ảnh nội thất'}>
        {/* Ảnh tĩnh đã nén WebP, không phụ thuộc API khi chưa đăng nhập. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/images/${photos[index]}.webp`} alt="" fetchPriority="high" />
        <div className="lf-login-gallery">
          <span aria-live="polite" aria-atomic="true">
            0{index + 1} <span aria-hidden="true" /> 0{photos.length}
          </span>
          {[-1, 1].map((step) => (
            <button
              key={step}
              type="button"
              aria-label={step < 0 ? (en ? 'Previous image' : 'Ảnh trước') : en ? 'Next image' : 'Ảnh tiếp theo'}
              onClick={() => setIndex((i) => (i + step + photos.length) % photos.length)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d={step < 0 ? 'M20 12H4m7-7-7 7 7 7' : 'M4 12h16m-7-7 7 7-7 7'} />
              </svg>
            </button>
          ))}
        </div>
      </aside>
      <header className="lf-login-intro">
        <svg
          width="64"
          height="56"
          viewBox="0 0 72 64"
          stroke="currentColor"
          fill="none"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 29 15 9Q30 1 55 10l-2 20M16 15q14-7 38 1M22 14l2 15m7-16 1 15m8-15v15m8-13-1 15" />
          <path d="m12 35 9-6q14-3 32 1l7 6-20 7-28-8v-4m0 4 1 4 27 8 20-7v-4m-20 7v4M15 40l-3 15m26-8 1 13m18-19 3 14M24 43v7" />
          <path d="M12 35 8 23q5-3 12-3m40 16 3-13-9-2M8 23l27 7 5 13m-5-13 9-3" />
        </svg>
        <h1>{en ? 'Sign in' : 'Đăng nhập'}</h1>
        <p>{en ? 'Linh’s Furniture administration' : 'Trang quản trị Linh’s Furniture'}</p>
      </header>
    </>
  );
}
