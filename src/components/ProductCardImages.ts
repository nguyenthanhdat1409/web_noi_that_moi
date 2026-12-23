import { slotImage, type SlotImage } from '@/lib/roomImages';

/** Only a public, published document with the same ID can supply alternate photos. */
export async function productPhotos(id: string, signal: AbortSignal): Promise<SlotImage[]> {
  if (!/^\d{1,12}$/.test(id)) return [];
  try {
    const res = await fetch(`/api/products/${id}?depth=1&select[featuredImage]=true&select[gallery]=true&select[_status]=true`, {
      signal, credentials: 'omit', redirect: 'error',
    });
    if (!res.ok) return [];
    const doc = await res.json();
    if (String(doc?.id) !== id || doc._status !== 'published') return [];
    const gallery: unknown[] = Array.isArray(doc.gallery) ? doc.gallery : [];
    return [doc.featuredImage, ...gallery].map(item => slotImage(item, 'card'))
      .filter((image): image is SlotImage => !!image);
  } catch {
    return [];
  }
}
