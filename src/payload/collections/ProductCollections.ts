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
    defaultColumns: ['title', 'showOnIndex', 'featured', '_status', 'updatedAt'],
    listSearchableFields: ['title', 'slug'],
    description: {
      vi: 'Trang /bo-suu-tap chỉ hiện bộ sưu tập đã Xuất bản và bật "Hiện ở trang Bộ sưu tập". Mỗi bộ sưu tập có thể chọn các "Bộ sưu tập con" (giống bài viết: tiêu đề, ảnh, nội dung, sản phẩm) – tạo bộ sưu tập con như một bộ sưu tập bình thường, xuất bản, rồi chọn ở bộ sưu tập cha.',
      en: 'The /bo-suu-tap page lists only Published collections with "Show on Collections page" on. Each collection can pick "Child collections" (like posts: title, image, content, products) – create a child as a normal collection, publish it, then select it on the parent.',
    },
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
      // Ảnh bìa: dùng cho thẻ ở /bo-suu-tap và ảnh của mục khi là bộ sưu tập con.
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
      admin: { description: { vi: 'Kéo để sắp thứ tự hiển thị.', en: 'Drag to set the display order.' } },
    },
    {
      name: 'children',
      type: 'relationship',
      relationTo: 'product-collections',
      hasMany: true,
      label: { vi: 'Bộ sưu tập con', en: 'Child collections' },
      // Không tự chọn chính mình.
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
      admin: {
        description: {
          vi: 'Hiện bên dưới trang bộ sưu tập này như các bài viết (ảnh bìa, tên, mô tả, sản phẩm). Chỉ bộ sưu tập con đã Xuất bản mới hiện. Kéo để sắp thứ tự.',
          en: 'Shown under this collection page like posts (cover, title, description, products). Only Published children appear. Drag to reorder.',
        },
      },
    },
    {
      name: 'showOnIndex',
      type: 'checkbox',
      defaultValue: false,
      label: { vi: 'Hiện ở trang Bộ sưu tập', en: 'Show on Collections page' },
      admin: {
        position: 'sidebar',
        description: {
          vi: 'Bật để đưa lên trang /bo-suu-tap. Bộ sưu tập con thường để tắt (chỉ hiện trong bộ sưu tập cha).',
          en: 'Turn on to list on /bo-suu-tap. Child collections usually stay off (shown only inside their parent).',
        },
      },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      label: { vi: 'Nổi bật', en: 'Featured' },
      admin: { position: 'sidebar', description: { vi: 'Đưa lên đầu trang /bo-suu-tap.', en: 'Listed first on /bo-suu-tap.' } },
    },
    seoGroup,
  ],
  hooks: {
    afterChange: [auditAfterChange],
    afterDelete: [auditAfterDelete],
  },
};
