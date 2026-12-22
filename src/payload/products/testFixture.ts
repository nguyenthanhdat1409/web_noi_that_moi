import type { Payload } from 'payload';
import path from 'node:path';

export async function productFixture(payload: Payload, run: string) {
  const cat = await payload.create({ collection: 'categories', data: { title: 'Test ' + run, slug: 'test-' + run.toLowerCase() } as never });
  const media = await payload.create({ collection: 'media', filePath: path.resolve('public/images/logo.png'), data: { alt: 'Test ' + run } });
  return {
    fields: { featuredImage: media.id, categories: [cat.id] },
    async cleanup() {
      await payload.delete({ collection: 'media', id: media.id });
      await payload.delete({ collection: 'categories', id: cat.id });
    },
  };
}
