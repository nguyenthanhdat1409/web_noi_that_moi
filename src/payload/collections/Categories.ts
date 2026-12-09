import type { CollectionConfig } from 'payload';
import { anyone, isAdmin } from '../access';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';
import { seoGroup, slugField } from '../fields/slug';

export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: {
    singular: { vi: 'Danh mục', en: 'Category' },
    plural: { vi: 'Danh mục', en: 'Categories' },
  },
  admin: {
    group: { vi: 'Sản phẩm', en: 'Catalog' },
    useAsTitle: 'title',
    defaultColumns: ['title', 'parent', 'order', 'showInMegaMenu'],
    listSearchableFields: ['title', 'slug'],
  },
  defaultSort: 'order',
  access: {
    read: anyone,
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
      label: { vi: 'Tên danh mục', en: 'Title' },
    },
    slugField('title'),
    {
      name: 'parent',
      type: 'relationship',
      relationTo: 'categories',
      label: { vi: 'Danh mục cha', en: 'Parent category' },
      admin: {
        position: 'sidebar',
        components: { Cell: '/payload/components/admin/ParentCategoryCell#ParentCategoryCell' },
        description: {
          vi: 'Danh mục theo LOẠI sản phẩm. VD: "Sofa góc chữ L" thuộc "Sofa & ghế". Để trống = nhóm cấp 1 trong menu Sản phẩm. Phòng (Theo phòng) cấu hình ở Menu điều hướng.',
          en: 'Categories by product TYPE. E.g. "L-shaped sofas" under "Sofas & chairs". Empty = top-level group in the Products menu. Rooms are configured in Navigation.',
        },
      },
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
    },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      label: { vi: 'Mô tả', en: 'Description' },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: { vi: 'Ảnh đại diện', en: 'Image' },
    },
    {
      name: 'order',
      type: 'number',
      defaultValue: 0,
      label: { vi: 'Thứ tự', en: 'Order' },
      admin: { position: 'sidebar' },
    },
    {
      name: 'showInMegaMenu',
      type: 'checkbox',
      defaultValue: true,
      label: { vi: 'Hiện trong menu Sản phẩm', en: 'Show in Products menu' },
      admin: { position: 'sidebar' },
    },
    seoGroup,
  ],
  hooks: {
    afterChange: [auditAfterChange],
    afterDelete: [auditAfterDelete],
  },
};
