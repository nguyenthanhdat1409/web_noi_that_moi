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
    description: {
      vi: 'Mỗi bộ sưu tập đã xuất bản, có sản phẩm, nội dung hoặc hình ảnh, tự thành một mục con trong menu "Thương hiệu" và trang /thuong-hieu. Bản nháp không hiện.',
      en: 'Each published collection with products, content or an image appears in the "Brands" menu and on /thuong-hieu. Drafts stay hidden.',
    },
    useAsTitle: 'title',
    defaultColumns: ['title', 'coverImage', '_status', 'updatedAt'],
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
      label: { vi: 'Tiêu đề bộ sưu tập', en: 'Title' },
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
      label: { vi: 'Nội dung', en: 'Content' },
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      label: { vi: 'Hình ảnh', en: 'Cover image' },
    },
    {
      name: 'products',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      label: { vi: 'Sản phẩm liên quan', en: 'Related products' },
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
