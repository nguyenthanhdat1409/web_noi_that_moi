import type { CollectionConfig } from 'payload';
import { isAdmin, publishedOrLoggedIn } from '../access';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';
import { seoGroup, slugField } from '../fields/slug';

export const ProductCollections: CollectionConfig = {
  slug: 'product-collections',
  labels: {
    singular: { vi: 'Bộ sưu tập', en: 'Collection' },
    plural: { vi: 'Bộ sưu tập', en: 'Collections' },
  },
  admin: {
    group: { vi: 'Sản phẩm', en: 'Catalog' },
    useAsTitle: 'title',
    defaultColumns: ['title', 'featured', '_status', 'updatedAt'],
    listSearchableFields: ['title', 'slug'],
  },
  versions: { drafts: true },
  trash: true,
  access: {
    read: publishedOrLoggedIn,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      localized: true,
      required: true,
      label: { vi: 'Tên bộ sưu tập', en: 'Title' },
    },
    slugField('title'),
    {
      name: 'kicker',
      type: 'text',
      localized: true,
      label: { vi: 'Dòng giới thiệu ngắn', en: 'Kicker' },
    },
    {
      name: 'description',
      type: 'richText',
      localized: true,
      label: { vi: 'Mô tả', en: 'Description' },
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      label: { vi: 'Ảnh bìa', en: 'Cover image' },
    },
    {
      name: 'products',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      label: { vi: 'Sản phẩm', en: 'Products' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      label: { vi: 'Nổi bật', en: 'Featured' },
      admin: { position: 'sidebar' },
    },
    seoGroup,
  ],
  hooks: {
    afterChange: [auditAfterChange],
    afterDelete: [auditAfterDelete],
  },
};
