// PAYLOAD_DB_PUSH=false npm run payload run scripts/check-translations.ts
import config from '@payload-config';
import { getPayload } from 'payload';
import { missingTranslations } from '../src/payload/components/admin/translations';

if (process.env.PAYLOAD_DB_PUSH !== 'false') throw Error('Set PAYLOAD_DB_PUSH=false');
const payload = await getPayload({ config, disableOnInit: true });
const opts = { depth: 0, locale: 'all', fallbackLocale: false, overrideAccess: true } as const;
let count = 0;
function check(scope: string, doc: unknown) {
  for (const { path } of missingTranslations(doc)) {
    console.log('Missing EN', scope, path);
    count++;
  }
}
try {
  for (const slug of ['homepage', 'footer', 'site-settings', 'navigation', 'room-images', 'reviews'] as const) {
    check(slug, await payload.findGlobal({ ...opts, slug }));
  }
  for (const collection of ['pages', 'posts', 'categories', 'products', 'product-collections', 'media'] as const) {
    let page = 1;
    while (true) {
      const batch = await payload.find({ ...opts, collection, draft: false, limit: 100, page });
      for (const doc of batch.docs) {
        if (!('_status' in doc) || doc._status === 'published') check(collection + '/' + doc.id, doc);
      }
      if (!batch.hasNextPage) break;
      page++;
    }
  }
  console.log('Total missing EN fields:', count);
} finally {
  await payload.destroy();
}
