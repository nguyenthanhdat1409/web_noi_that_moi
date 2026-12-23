import { afterEach, describe, expect, it, vi } from 'vitest';
import { productPhotos } from './ProductCardImages';

const signal = new AbortController().signal;
afterEach(() => vi.unstubAllGlobals());

describe('product card gallery recovery', () => {
  it('uses only valid photos of the requested published product, omitting credentials', async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({
      id: 55, _status: 'published', featuredImage: null,
      gallery: [100, null, { url: 'invalid' }, { url: '/bad', mimeType: 'video/mp4' }, { url: '/real', sizes: { card: { url: '/small' } } }],
    }));
    vi.stubGlobal('fetch', fetcher);
    expect(await productPhotos('55', signal)).toMatchObject([{ src: '/small', original: '/real' }]);
    expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/api/products/55?'), expect.objectContaining({ credentials: 'omit' }));
  });

  it('keeps the branded fallback for unauthorized, malformed, mismatched or draft responses', async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(new Response('', { status: 403 }))
      .mockResolvedValueOnce(new Response('not JSON'))
      .mockResolvedValueOnce(Response.json({ id: 11, _status: 'published', gallery: [{ url: '/other' }] }))
      .mockResolvedValueOnce(Response.json({ id: 10, _status: 'draft', featuredImage: { url: '/draft' } }));
    vi.stubGlobal('fetch', fetcher);
    for (const id of ['abc', '10', '10', '10', '10', '10']) expect(await productPhotos(id, signal)).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(5);
  });
});
