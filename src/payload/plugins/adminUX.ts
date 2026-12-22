import type { CollectionConfig, Config, Field, Plugin } from 'payload';

export const listColumns: Record<string, string[]> = {
  'product-collections': ['title', 'coverImage', '_status', 'updatedAt'],
  pages: ['title', '_status', 'updatedAt'],
  posts: ['title', '_status', 'updatedAt'],
  leads: ['name', 'phone', 'type', 'status', 'createdAt'],
};

const createLists = ['products', 'categories', 'product-collections', 'orders', 'appointments'];
const translatedDocs = ['products', 'pages', 'posts'];
const collectionNames: Record<string, string> = {
  leads: 'Khách liên hệ',
  'product-imports': 'Nhập từ Excel',
  media: 'Thư viện ảnh',
};
const seoLabels: Record<string, string> = { title: 'Tiêu đề', description: 'Mô tả', image: 'Ảnh' };
const label = (vi: string, en: string) => ({ vi, en });

function presentField(field: Field, slug: string, group = ''): Field {
  if (field.type === 'tabs') {
    return {
      ...field,
      tabs: field.tabs.map((tab) => {
        const vi = typeof tab.label === 'object' && tab.label ? tab.label.vi : tab.label;
        const title = slug !== 'products' ? tab.label
          : vi === 'Liên kết' ? label('Danh mục & liên quan', 'Relations')
          : vi === 'Biến thể' ? label('Kích cỡ / màu', 'Variants') : tab.label;
        return { ...tab, label: title, fields: tab.fields.map((child) => presentField(child, slug)) };
      }),
    } as Field;
  }
  if (field.type === 'group' || field.type === 'row' || field.type === 'collapsible') {
    const parent = 'name' in field && field.name ? field.name : group;
    return { ...field, fields: field.fields.map((child) => presentField(child, slug, parent)) } as Field;
  }
  if (!('name' in field) || !field.name) return field;
  if (group === 'seo' && seoLabels[field.name]) {
    return { ...field, label: label(seoLabels[field.name], field.name[0].toUpperCase() + field.name.slice(1)) } as Field;
  }
  if (field.name === 'lead' && field.type === 'relationship' && field.relationTo === 'leads') {
    return { ...field, label: label('Khách liên hệ', 'Lead') };
  }
  if (field.name === 'slug' && field.type === 'text') return { ...field, label: label('Đường dẫn (tự tạo)', 'Slug') };
  if (field.name === 'coverCutout' && field.type === 'checkbox') return { ...field, label: label('Ảnh bìa nền trong suốt', 'Cut-out cover image') };
  if (field.name === 'layout' && field.type === 'blocks') {
    return { ...field, labels: { singular: label('khối nội dung', 'block'), plural: label('khối nội dung', 'blocks') } };
  }
  if (field.name === 'variants' && field.type === 'array' && slug === 'products') {
    const plural = label('Kích cỡ / màu', 'Variants');
    return { ...field, label: plural, labels: { singular: label('kích cỡ / màu', 'Variant'), plural } };
  }
  if (slug === 'audit-logs' && field.name === 'entity' && field.type === 'text') {
    return { ...field, admin: { ...field.admin, components: { ...field.admin?.components, Cell: '/payload/components/admin/AuditEntityCell#AuditEntityCell' } } };
  }
  return field;
}

function presentCollection(collection: CollectionConfig): CollectionConfig {
  const { slug } = collection;
  const title = collectionNames[slug];
  const columns = listColumns[slug];
  const admin = { ...collection.admin, hideAPIURL: true };
  if (columns) {
    admin.defaultColumns = [...columns];
    admin.useAsTitle = columns[0];
  }
  if (slug === 'products') admin.listSearchableFields = ['name', 'code', 'searchText'];
  if (columns || createLists.includes(slug)) {
    admin.components = {
      ...admin.components,
      beforeList: [
        ...(admin.components?.beforeList ?? []),
        { path: '/payload/components/admin/ListTools#ListTools', clientProps: { resetColumns: Boolean(columns), showCreate: createLists.includes(slug) } },
      ],
    };
  }
  const fields = collection.fields.map((field) => presentField(field, slug));
  // Payload merges these overrides with the built-in upload field during sanitization.
  if (collection.upload && !fields.some((field) => 'name' in field && field.name === 'mimeType')) {
    fields.push({ name: 'mimeType', type: 'text', label: label('Loại file', 'File type'), admin: { hidden: true, readOnly: true } });
  }
  let versions = collection.versions;
  if (translatedDocs.includes(slug)) {
    fields.unshift({ name: 'translationHelp', type: 'ui', admin: { components: { Field: '/payload/components/admin/TranslationHelp#TranslationHelp' } } });
    // Display the native draft action on existing documents as well as new ones.
    if (typeof versions === 'object' && typeof versions.drafts === 'object' && typeof versions.drafts.autosave === 'object') {
      versions = { ...versions, drafts: { ...versions.drafts, autosave: { ...versions.drafts.autosave, showSaveDraftButton: true } } };
    }
  }
  const labels = collection.labels;
  return {
    ...collection, admin, fields, versions,
    ...(title && labels && {
      labels: {
        singular: slug === 'leads' ? label(title, 'Lead') : labels.singular,
        plural: { ...(typeof labels.plural === 'object' ? labels.plural : {}), vi: title },
      },
    }),
  };
}

export const adminUX: Plugin = (config: Config): Config => {
  const translations = config.i18n?.translations;
  type Overrides = Partial<Record<'general' | 'fields' | 'error' | 'version', Record<string, string>>>;
  const vi = translations?.vi as Overrides | undefined;
  const en = translations?.en as Overrides | undefined;
  return {
    ...config,
    collections: config.collections?.map(presentCollection),
    globals: config.globals?.map((global) => ({
      ...global, admin: { ...global.admin, hideAPIURL: true },
      fields: global.fields.map((field) => presentField(field, global.slug)),
    })),
    i18n: {
      ...config.i18n,
      translations: {
        ...translations,
        vi: {
          ...vi,
          general: { ...vi?.general, language: 'Ngôn ngữ giao diện', locale: 'Đang nhập nội dung', selectValue: 'Chọn...', lastModified: 'Sửa lần cuối' },
          fields: { ...vi?.fields, addLabel: 'Thêm {{label}}' },
          error: {
            ...vi?.error,
            correctInvalidFields: 'Vui lòng sửa các ô chưa hợp lệ.',
            followingFieldsInvalid_one: 'Ô sau không hợp lệ:',
            followingFieldsInvalid_other: 'Các ô sau không hợp lệ:',
          },
          version: { ...vi?.version, publishChanges: 'Đăng lên web', publish: 'Đăng lên web', unpublish: 'Gỡ khỏi web', versions: 'Lịch sử chỉnh sửa' },
        },
        en: { ...en, general: { ...en?.general, language: 'Interface language', locale: 'Editing content in' } },
      },
    },
  };
};
