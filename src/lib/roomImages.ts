import { versionedMediaUrl } from './mediaVersion';
import { roomImageField } from './roomImageFields';

export type SlotImage = {
  src: string;
  original?: string;
  position?: string;
  portrait?: boolean;
  square?: boolean;
  alt?: string;
};

export function safeImageUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const src = value.trim();
  if (!src || /[\\\u0000-\u001f]/.test(src) || !/^(?:\/(?!\/)|https?:\/\/[^/])/i.test(src)) return '';
  try {
    const url = new URL(src, 'https://local.invalid');
    if (url.username || url.password || /\/$|\/(?:undefined|null)$/i.test(url.pathname)) return '';
    if (url.pathname.startsWith('/api/media/file/')) return url.pathname + url.search;
    return src;
  } catch {
    return '';
  }
}

export function focalPosition(x: unknown, y: unknown) {
  const percent = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 50;
  return percent(x) + '% ' + percent(y) + '%';
}

export function slotImage(value: unknown, size: 'thumbnail' | 'card' | 'large'): SlotImage | undefined {
  if (!value || typeof value !== 'object') return;
  const media = value as {
    url?: unknown; sizes?: Record<string, { url?: unknown }>;
    updatedAt?: unknown; alt?: unknown; mimeType?: unknown; width?: number; height?: number; focalX?: number; focalY?: number;
  };
  if (typeof media.mimeType === 'string' && !media.mimeType.startsWith('image/')) return;
  const original = versionedMediaUrl(safeImageUrl(media.url), media.updatedAt);
  const src = versionedMediaUrl(safeImageUrl(media.sizes?.[size]?.url), media.updatedAt) || original;
  if (!src) return;
  const ratio = media.width && media.height ? media.width / media.height : 0;
  return {
    src, original: original && original !== src ? original : undefined,
    alt: typeof media.alt === 'string' ? media.alt : '',
    position: focalPosition(media.focalX, media.focalY),
    portrait: ratio > 0 && ratio < 1,
    square: ratio >= 1 && ratio < 1.2,
  };
}

export function roomImagesFor(doc: Record<string, unknown> | null, href: string, legacy?: unknown) {
  const key = roomImageField(href);
  const cover = doc && key ? doc[key] : legacy;
  const mobile = doc && key ? doc[key + 'Mobile'] : null;
  const card = doc && key ? doc[key + 'Card'] : null;
  // Fall through only within this room. Unpopulated IDs and videos are not images.
  const desktop = slotImage(cover, 'large') ?? slotImage(mobile, 'large') ?? slotImage(card, 'large');
  const tile = slotImage(card, 'card') ?? slotImage(cover, 'card') ?? slotImage(mobile, 'card');
  const thumb = slotImage(card, 'thumbnail') ?? slotImage(cover, 'thumbnail') ?? slotImage(mobile, 'thumbnail');
  return { desktop, mobile: slotImage(mobile, 'large') ?? desktop, tile, thumb };
}
