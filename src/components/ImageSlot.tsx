'use client';

import Image from 'next/image';
import { useState } from 'react';
import { safeImageUrl } from '@/lib/roomImages';
import styles from './ImageSlot.module.css';

type Props = {
  src?: string | null;
  fallback?: (string | undefined)[];
  alt: string;
  sizes: string;
  priority?: boolean;
  position?: string;
  className?: string;
  fit?: 'contain' | 'cover';
  label?: string;
  onExhausted?: () => void;
  overlay?: boolean;
};

/** The parent owns the aspect ratio. Only the admin passes a size recommendation as label. */
export default function ImageSlot({ src, fallback = [], alt, sizes, priority, position, className, fit, label, onExhausted, overlay }: Props) {
  const candidates = [...new Set([src, ...fallback].map(safeImageUrl).filter(Boolean))];
  return <Slot key={JSON.stringify(candidates)} {...{ candidates, alt, sizes, priority, position, className, fit, label, onExhausted, overlay }} />;
}

function Slot({ candidates, alt, sizes, priority, position, className, fit, label, onExhausted, overlay }: Props & { candidates: string[] }) {
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState('');
  const url = candidates[index];
  if (!url) return overlay ? null : (
    <span className={styles.empty} aria-hidden={!label}>
      {label || <span className={styles.mark}>Linh’s</span>}
    </span>
  );

  return (
    <>
      {!overlay && loaded !== url && <span className={styles.loading} aria-hidden="true" />}
      <Image
        key={url}
        src={url}
        alt={alt}
        sizes={sizes}
        fill
        priority={priority}
        className={className}
        unoptimized={/^https?:/i.test(url)}
        style={{ objectPosition: position, objectFit: fit, opacity: overlay && loaded !== url ? 0 : undefined }}
        onLoad={() => setLoaded(url)}
        onError={() => {
          setIndex(index + 1);
          if (!candidates[index + 1]) onExhausted?.();
        }}
      />
    </>
  );
}
