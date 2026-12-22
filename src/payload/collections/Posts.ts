import type { CollectionConfig } from 'payload';
import { isAdmin, publishedOrLoggedIn } from '../access';
import { previewUrl } from '../blocks/shared';
import { seoGroup, slugField } from '../fields/slug';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';

const postPath = (doc: Record<string, unknown> | undefined) =>
  `/cam-hung/${typeof doc?.slug === 'string' ? doc.slug : ''}`;

// Bài viết blog "Cảm hứng".
export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: { vi: 'Bài viết', en: 'Post' }, plural: { vi: 'Cảm hứng (bài viết)', en: 'Posts' } },
  admin: {
    group: { vi: 'Nội dung', en: 'Content' },
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'publishedAt', '_status'],
    preview: (doc, { locale }) => previewUrl(postPath(doc), locale),
    livePreview: {
      url: ({ data, locale }) => previewUrl(postPath(data), locale?.code),
    },
  },
  access: {
    read: publishedOrLoggedIn,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  defaultSort: '-publishedAt',
  versions: {
    // validate: mở "Tạo mới" không tự tạo bản nháp rỗng (xem Products.ts).
    drafts: { autosave: { interval: 2000 }, validate: true },
    maxPerDoc: 30,
  },
  trash: true,
  hooks: {
    afterChange: [auditAfterChange],
    afterDelete: [auditAfterDelete],
  },
  fields: [
    { name: 'title', type: 'text', localized: true, required: true, label: { vi: 'Tiêu đề', en: 'Title' } },
    slugField('title'),
    {
      name: 'category',
      type: 'text',
      localized: true,
      label: { vi: 'Chuyên mục', en: 'Category' },
      admin: { placeholder: 'Bố trí căn hộ' },
    },
    { name: 'excerpt', type: 'textarea', localized: true, label: { vi: 'Tóm tắt', en: 'Excerpt' } },
    { name: 'coverImage', type: 'upload', relationTo: 'media', label: { vi: 'Ảnh bìa', en: 'Cover image' } },
    {
      name: 'coverCutout',
      type: 'checkbox',
      defaultValue: false,
      label: { vi: 'Ảnh bìa tách nền', en: 'Cut-out cover image' },
    },
    { name: 'content', type: 'richText', localized: true, label: { vi: 'Nội dung', en: 'Content' } },
    {
      name: 'relatedProducts',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      admin: { components: { afterInput: ['/payload/components/admin/RelatedProductNotice'] } },
      label: { vi: 'Sản phẩm liên quan', en: 'Related products' },
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'users',
      label: { vi: 'Tác giả', en: 'Author' },
      admin: { position: 'sidebar' },
      defaultValue: ({ user }) => user?.id,
    },
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      label: { vi: 'Ngày đăng', en: 'Published at' },
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
      hooks: {
        beforeChange: [
          ({ value, siblingData }) => {
            if (!value && siblingData?._status === 'published') return new Date().toISOString();
            return value;
          },
        ],
      },
    },
    seoGroup,
  ],
};
