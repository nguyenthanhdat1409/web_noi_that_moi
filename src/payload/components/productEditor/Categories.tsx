'use client';
import { SelectInput, useConfig, useField, useFormFields, useLocale } from '@payloadcms/ui';
import type { RelationshipFieldClientComponent } from 'payload';
import { useEffect, useMemo, useState } from 'react';
import { fetchJSON } from '../products/shared';
import { categoryTree, matches, relID, roomNames, type Category, type MenuGroup, type Relation } from './categoryTree';

async function loadOptions(api: string, collection: string, locale: string, signal: AbortSignal) {
  const params = new URLSearchParams({
    depth: '0',
    limit: '200',
    locale,
    'fallback-locale': 'vi',
    sort: 'id',
    'select[title]': 'true',
  });
  if (collection === 'categories') {
    params.set('select[slug]', 'true');
    params.set('select[parent]', 'true');
  }
  const docs: Category[] = [];
  for (let page = 1; ; page++) {
    const result = await fetchJSON<{ docs: Category[]; hasNextPage: boolean }>(`${api}/${collection}?${params}&page=${page}`, {
      signal,
    });
    docs.push(...result.docs);
    if (!result.hasNextPage) return docs;
  }
}

export const CategoryPicker: RelationshipFieldClientComponent = ({ field, path, readOnly }) => {
  const {
    config: {
      routes: { api },
    },
  } = useConfig();
  const { code } = useLocale();
  const { value, setValue, disabled, showError } = useField<Relation[]>({ path });
  const primary = useField<Relation | null>({ path: 'primaryCategory' });
  const rooms = useFormFields(([fields]) => fields.rooms?.value as string[] | undefined);
  const collections = useFormFields(([fields]) => fields.collections?.value as Relation[] | undefined);
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<Category[]>([]);
  const [menu, setMenu] = useState<MenuGroup[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const onError = () => {
      if (!signal.aborted) setFailed(true);
    };
    loadOptions(api, 'categories', code, signal).then(setCategories).catch(onError);
    loadOptions(api, 'product-collections', code, signal).then(setGroups).catch(onError);
    fetchJSON<{ megaMenu?: MenuGroup[] }>(`${api}/globals/navigation?depth=0&locale=${code}&select[megaMenu]=true`, { signal })
      .then((nav) => setMenu(nav.megaMenu ?? []))
      .catch(onError);
    return () => controller.abort();
  }, [api, code, attempt]);

  const tree = useMemo(() => categoryTree(categories), [categories]);
  const ids = (value ?? []).map(relID);
  const nodes = [...new Set(ids.flatMap(tree.path))];
  const pages = [
    ...nodes.map((n) => n.title),
    ...roomNames(rooms ?? [], nodes, menu),
    ...(collections ?? []).map(relID).map((id) => groups.find((g) => String(g.id) === String(id))?.title ?? `#${id}`),
  ];
  return (
    <div>
      <SelectInput
        path={path}
        name={field.name}
        label={field.label}
        required
        hasMany
        placeholder="Tìm theo tên hoặc tên danh mục cha…"
        description="Chọn ít nhất một danh mục khi xuất bản. Danh mục cha tự bao gồm sản phẩm ở mục con."
        readOnly={readOnly || disabled || !categories.length}
        showError={showError}
        options={tree.options}
        value={ids.map(String)}
        filterOption={({ label }, query) => matches(label, query)}
        onChange={(options) => {
          const next = (Array.isArray(options) ? options : []).map((o) => tree.byID.get(String(o.value))?.id ?? o.value);
          setValue(next);
          if (primary.value != null && !next.map(String).includes(String(relID(primary.value)))) primary.setValue(null);
        }}
      />
      {failed && (
        <p role="alert">
          Chưa tải đủ danh sách.{' '}
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              retry(attempt + 1);
            }}
          >
            Thử lại
          </button>
        </p>
      )}
      <p aria-live="polite">Sản phẩm sẽ xuất hiện ở: {pages.join(' · ') || 'Chưa chọn nơi hiển thị'}</p>
    </div>
  );
};
