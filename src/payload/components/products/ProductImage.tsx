'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { Icon } from '../admin/icons';
import type { MediaDoc } from './data';

type Variant = 'thumb' | 'card' | 'large';

/**
 * Đưa URL file media về đường dẫn tương đối cùng domain với trang admin.
 * URL tuyệt đối do Payload sinh dựa trên NEXT_PUBLIC_SERVER_URL; nếu admin mở ở domain khác
 * (domain riêng, bản preview của Vercel...) ảnh vẫn tải được từ chính domain đang mở.
 */
export function sameOrigin(url: string): string {
  try {
    const u = new URL(url, 'http://local.invalid');
    if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/media/')) return `${u.pathname}${u.search}`;
  } catch {
    /* giữ nguyên */
  }
  return url;
}

/** Danh sách URL thử lần lượt: bản vừa khung → ảnh lớn hơn → ảnh gốc (dự phòng khi 1 bản resize lỗi). */
export function mediaCandidates(m: MediaDoc | null | undefined, variant: Variant): string[] {
  if (!m) return [];
  const s = m.sizes ?? {};
  const order =
    variant === 'thumb'
      ? [s.thumbnail?.url, s.card?.url, m.url]
      : variant === 'card'
        ? [s.card?.url, m.url, s.thumbnail?.url]
        : [s.large?.url, m.url, s.card?.url, s.thumbnail?.url];
  const out: string[] = [];
  for (const u of order) {
    if (typeof u !== 'string' || !u) continue;
    const rel = sameOrigin(u);
    if (!out.includes(rel)) out.push(rel);
    // Bản dự phòng: URL tuyệt đối gốc (trường hợp hiếm file chỉ phục vụ ở domain cấu hình).
    if (rel !== u && !out.includes(u)) out.push(u);
  }
  return out;
}

export function ProductImage({
  media,
  variant = 'card',
  alt,
  className,
  loading = 'lazy',
}: {
  media: MediaDoc | null | undefined;
  variant?: Variant;
  alt?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}) {
  const candidates = useMemo(() => mediaCandidates(media, variant), [media, variant]);
  const [idx, setIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const key = candidates.join('|');

  useEffect(() => {
    setIdx(0);
    setLoaded(false);
  }, [key]);

  const src = candidates[idx];
  const failed = !src;
  const cls = ['lf-pimg', loaded ? 'is-loaded' : '', failed ? 'is-empty' : '', className].filter(Boolean).join(' ');

  return (
    <span className={cls}>
      {failed ? (
        <span className="lf-pimg__empty" title={media ? 'Không tải được ảnh' : 'Chưa có ảnh'}>
          <Icon name="image" size={26} />
          <small>{media ? 'Không tải được ảnh' : 'Chưa có ảnh'}</small>
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt={alt ?? media?.alt ?? ''}
          loading={loading}
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setIdx((i) => i + 1);
          }}
        />
      )}
    </span>
  );
}
