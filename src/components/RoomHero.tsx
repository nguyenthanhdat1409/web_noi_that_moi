'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import type { SlotImage } from '@/lib/roomImages';
import styles from './RoomImages.module.css';

export default function RoomHero({ desktop, mobile, children }: {
  desktop?: SlotImage; mobile?: SlotImage; children: ReactNode;
}) {
  const [broken, setBroken] = useState<string[]>([]);
  const available = (image?: SlotImage) => [image?.src, image?.original].find(url => url && !broken.includes(url));
  const wide = available(desktop);
  const small = available(mobile);
  const left = wide ? desktop : mobile;
  const right = small ? mobile : desktop;
  return (
    <header className={`room-hero ${styles.cover}`}
      data-split={left?.portrait || left?.square}
      data-mobile-split={right?.portrait}
      style={{ '--focus': left?.position, '--mobile-focus': right?.position } as CSSProperties}
    >
      {(wide || small) && (
        <picture className={styles.photo}>
          {small && small !== wide && <source media="(max-width: 767px)" srcSet={small} />}
          {/* Native art direction downloads only the selected Payload derivative. */}
          <img src={wide || small} alt="" fetchPriority="high" onError={() => {
            const smallScreen = window.matchMedia('(max-width: 767px)').matches;
            const failed = (smallScreen && small) || wide || small;
            if (failed) setBroken(prev => [...prev, failed]);
          }} />
        </picture>
      )}
      {children}
    </header>
  );
}
