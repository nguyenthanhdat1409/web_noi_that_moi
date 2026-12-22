'use client';

import { useConfig, useDocumentDrawer, useFormFields, useTranslation } from '@payloadcms/ui';
import { useEffect, useState } from 'react';
import ImageSlot from '@/components/ImageSlot';
import { slotImage } from '@/lib/roomImages';
import { guides, imageWarnings, type Guide } from '@/lib/roomImagesGuide';
import styles from './UploadHelp.module.css';

type Media = { id: number; width?: number; height?: number; filesize?: number; updatedAt?: string };

function Preview({ id, guide, en, readOnly }: { id: number; guide: Guide; en: boolean; readOnly?: boolean }) {
  const { config: { routes: { api } } } = useConfig();
  const [media, setMedia] = useState<Media | null>();
  const [Drawer, Toggle, { closeDrawer }] = useDocumentDrawer({ collectionSlug: 'media', id });
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${api}/media/${id}?depth=0`, { signal: controller.signal, cache: 'no-store' })
      .then(async r => r.ok ? r.json() : null)
      .then(doc => {
        if (!controller.signal.aborted) setMedia(doc?.id === id ? doc : null);
      }).catch(() => { if (!controller.signal.aborted) setMedia(null); });
    return () => controller.abort();
  }, [api, id]);

  const image = slotImage(media, 'thumbnail');
  const [, , width, height] = guides[guide];
  const warnings = imageWarnings(guide, media?.width ?? 0, media?.height ?? 0, media?.filesize ?? 0, en);
  const ratio = guide === 'showroom' ? 16 / 9 : width / height;
  const contain = guide === 'showroom' || (guide === 'desktop' && (image?.portrait || image?.square)) ||
    (image?.portrait && (guide === 'mobile' || guide === 'tile'));
  return (
    <div className={styles.preview}>
      {image ? (
        <div className={styles.frame} style={{ aspectRatio: ratio }}>
          <ImageSlot key={media?.updatedAt} src={image.src} fallback={[image.original]} sizes="220px"
            alt="" position={image.position} fit={contain ? 'contain' : 'cover'} />
        </div>
      ) : media === null ? (en ? 'Preview unavailable' : 'Không tải được ảnh xem trước') : null}
      {media?.width && media.height ? <span>{media.width} × {media.height} px</span> : null}
      {warnings.length > 0 && <strong className={styles.warning}>{warnings.join(' · ')}</strong>}
      {!readOnly && (
        <>
          <Toggle className={styles.edit}>{en ? 'Crop or set focal point' : 'Cắt ảnh hoặc đặt điểm lấy nét'}</Toggle>
          <Drawer onSave={({ doc }) => { setMedia(doc as Media); closeDrawer(); }} />
        </>
      )}
    </div>
  );
}

export function UploadHelp({ path, guide, readOnly }: { path: string; guide: Guide; readOnly?: boolean }) {
  const { i18n } = useTranslation();
  const en = i18n.language === 'en';
  const value = useFormFields(([fields]) => fields[path]?.value);
  const ids = (Array.isArray(value) ? value : [value])
    .map(v => Number(v?.id ?? v)).filter(id => Number.isSafeInteger(id) && id > 0);
  const [vi, english, width, height] = guides[guide];
  const label = `${en ? english : vi} · ${width} × ${height} px`;
  return (
    <div className={styles.help}>
      {ids.length === 0 ? (
        <div className={styles.empty}><ImageSlot sizes="220px" alt="" label={label} /></div>
      ) : <strong>{label}</strong>}
      <span>JPG / WebP · {en ? 'under 2 MB' : 'dưới 2 MB'}</span>
      {guide === 'desktop' && <span>{en ? 'Source' : 'Ảnh gốc'} 2400 × 1350 px</span>}
      {ids.map(id => <Preview key={id} id={id} guide={guide} en={en} readOnly={readOnly} />)}
    </div>
  );
}
