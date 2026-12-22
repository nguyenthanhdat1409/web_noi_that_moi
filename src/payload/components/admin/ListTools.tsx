'use client';
import { useConfig, useListDrawerContext, useListQuery, usePreferences, useTableColumns, useTranslation } from '@payloadcms/ui';
import { getTranslation } from '@payloadcms/translations';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Icon } from './icons';

type Props = {
  collectionSlug: string;
  hasCreatePermission: boolean;
  newDocumentURL: string;
  resetColumns: boolean;
  showCreate: boolean;
};

export function ListTools({ collectionSlug, hasCreatePermission, newDocumentURL, resetColumns, showCreate }: Props) {
  const { config } = useConfig();
  const { i18n } = useTranslation();
  const { isInDrawer, allowCreate } = useListDrawerContext();
  const { getPreference, setPreference } = usePreferences();
  const { query } = useListQuery();
  const { resetColumnsState, columns } = useTableColumns();
  const collection = config.collections.find(({ slug }) => slug === collectionSlug);
  const pathname = usePathname();
  const isList = !isInDrawer && pathname.replace(/\/$/, '') === `${config.routes.admin}/collections/${collectionSlug}`;
  // Payload adds saved columns to history after mount. Respect only an explicit incoming selection.
  const explicitColumns = useRef(useSearchParams().has('columns'));

  // Use Payload's own column reset so filters, sort, page size and other users are untouched.
  useEffect(() => {
    if (!isList || !resetColumns || explicitColumns.current || query.preset || !collection) return;
    let cancelled = false;
    const key = `lf-list-columns-v1-${collectionSlug}`;
    async function initialize() {
      const done = await getPreference<{ applied: boolean } | null>(key);
      if (cancelled || done?.applied) return;
      const active = columns.filter((column) => column.active).map((column) => column.accessor);
      const stale = active.join() !== collection?.admin.defaultColumns?.join();
      if (stale) await resetColumnsState();
      await setPreference(key, { applied: true });
    }
    void initialize().catch(() => { /* The native column picker remains available. */ });
    return () => { cancelled = true; };
  }, [collection, collectionSlug, columns, getPreference, isList, query.preset, resetColumns, resetColumnsState, setPreference]);

  if (!isList || !showCreate || !hasCreatePermission || allowCreate === false || !newDocumentURL || !collection) return null;
  const name = getTranslation(collection.labels.singular, i18n).toLowerCase();
  return (
    <div className="lf-list-create">
      <a className="lf-btn lf-btn--primary" href={newDocumentURL}>
        <Icon name="plus" size={16} /> {i18n.language === 'en' ? 'Add' : 'Thêm'} {name}
      </a>
    </div>
  );
}
