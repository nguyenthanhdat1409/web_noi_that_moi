import { moneyComponents } from '../fields/money';
import type { CollectionConfig, Field } from 'payload';
import { adminFieldOnly, isAdmin, publishedOrLoggedIn } from '../access';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';
import { seoGroup, slugField } from '../fields/slug';

const SERVER_URL = () => process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';
const previewUrl = (slug: unknown) =>
  `${SERVER_URL()}/api/preview?secret=${process.env.PAYLOAD_PREVIEW_SECRET || ''}&path=/san-pham/${typeof slug === 'string' ? slug : ''}`;

// Giá chỉ admin được tạo/sửa (Sale không đổi giá).
const priceAccess = { create: adminFieldOnly, update: adminFieldOnly };

const priceFields = (): Field[] => [
  {
    type: 'row',
    fields: [
      {
        name: 'price',
        type: 'number',
        min: 0,
        label: { vi: 'Giá (VNĐ)', en: 'Price (VND)' },
        access: priceAccess,
        admin: { components: moneyComponents, width: '50%', description: { vi: 'Để trống = "Liên hệ"', en: 'Empty = "Contact us"' } },
      },
      {
        name: 'salePrice',
        type: 'number',
        min: 0,
        label: { vi: 'Giá khuyến mãi (VNĐ)', en: 'Sale price (VND)' },
        access: priceAccess,
        admin: { components: moneyComponents, width: '50%' },
      },
    ],
  },
];

export const Products: CollectionConfig = {
  slug: 'products',
  labels: {
    singular: { vi: 'Sản phẩm', en: 'Product' },
    plural: { vi: 'Sản phẩm', en: 'Products' },
  },
  admin: {
    group: { vi: 'Sản phẩm', en: 'Catalog' },
    useAsTitle: 'name',
    defaultColumns: ['featuredImage', 'name', 'code', 'price', 'availability', '_status'],
    listSearchableFields: ['name', 'code'],
    components: {
      beforeList: ['/payload/components/ProductImportHelp#ProductImportBar'],
      // Giao diện quản lý sản phẩm bằng hình ảnh (lưới / danh sách + panel chi tiết).
      // Drawer chọn sản phẩm và Thùng rác vẫn dùng bảng mặc định của Payload.
      views: { list: { Component: '/payload/components/products/ProductsListView#ProductsListView' } },
    },
    preview: (doc) => previewUrl(doc?.slug),
    livePreview: {
      url: ({ data }) => previewUrl(data?.slug),
    },
  },
  defaultSort: 'sortOrder',
  versions: {
    drafts: { autosave: { interval: 1500 } },
    maxPerDoc: 30,
  },
  trash: true,
  access: {
    read: publishedOrLoggedIn,
    create: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: { vi: 'Mã sản phẩm', en: 'Product code' },
      admin: { position: 'sidebar', description: { vi: 'VD: C815C', en: 'E.g. C815C' } },
    },
    slugField('name'),
    {
      name: 'availability',
      type: 'select',
      required: true,
      defaultValue: 'in-stock',
      label: { vi: 'Tình trạng', en: 'Availability' },
      options: [
        { value: 'in-stock', label: { vi: 'Có sẵn tại showroom', en: 'In stock at showroom' } },
        { value: 'new', label: { vi: 'Mới về', en: 'New arrival' } },
        { value: 'made-to-order', label: { vi: 'Nhận đặt làm', en: 'Made to order' } },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      label: { vi: 'Nổi bật (trang chủ)', en: 'Featured (homepage)' },
      admin: { position: 'sidebar' },
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: { vi: 'Thứ tự sắp xếp', en: 'Sort order' },
      admin: { position: 'sidebar' },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: { vi: 'Thông tin', en: 'Details' },
          fields: [
            {
              name: 'name',
              type: 'text',
              localized: true,
              required: true,
              label: { vi: 'Tên sản phẩm', en: 'Name' },
            },
            ...priceFields(),
            {
              name: 'material',
              type: 'text',
              localized: true,
              label: { vi: 'Chất liệu', en: 'Material' },
            },
            {
              name: 'shortDescription',
              type: 'textarea',
              localized: true,
              label: { vi: 'Mô tả ngắn', en: 'Short description' },
            },
            {
              name: 'description',
              type: 'richText',
              localized: true,
              label: { vi: 'Mô tả chi tiết', en: 'Description' },
            },
            {
              name: 'specs',
              type: 'array',
              label: { vi: 'Thông số kỹ thuật', en: 'Specifications' },
              labels: {
                singular: { vi: 'Thông số', en: 'Spec' },
                plural: { vi: 'Thông số', en: 'Specs' },
              },
              admin: {
                description: { vi: 'Kích thước, chất liệu gỗ, hoàn thiện...', en: 'Dimensions, wood, finish...' },
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'label',
                      type: 'text',
                      localized: true,
                      required: true,
                      label: { vi: 'Tên thông số', en: 'Label' },
                      admin: { width: '40%' },
                    },
                    {
                      name: 'value',
                      type: 'text',
                      localized: true,
                      required: true,
                      label: { vi: 'Giá trị', en: 'Value' },
                      admin: { width: '60%' },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: { vi: 'Hình ảnh & video', en: 'Images & video' },
          fields: [
            {
              name: 'featuredImage',
              type: 'upload',
              relationTo: 'media',
              required: false,
              label: { vi: 'Ảnh đại diện', en: 'Featured image' },
            },
            {
              name: 'gallery',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              label: { vi: 'Bộ ảnh', en: 'Gallery' },
            },
            {
              name: 'video',
              type: 'upload',
              relationTo: 'media',
              label: { vi: 'Video (tải lên)', en: 'Video (upload)' },
              filterOptions: { mimeType: { contains: 'video' } },
            },
            {
              name: 'videoUrl',
              type: 'text',
              label: { vi: 'Link video YouTube', en: 'YouTube URL' },
            },
          ],
        },
        {
          label: { vi: 'Biến thể', en: 'Variants' },
          fields: [
            {
              name: 'variants',
              type: 'array',
              label: { vi: 'Biến thể', en: 'Variants' },
              labels: {
                singular: { vi: 'Biến thể', en: 'Variant' },
                plural: { vi: 'Biến thể', en: 'Variants' },
              },
              admin: { initCollapsed: true },
              fields: [
                {
                  name: 'code',
                  type: 'text',
                  required: true,
                  label: { vi: 'Mã biến thể', en: 'Variant code' },
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'size', type: 'text', localized: true, label: { vi: 'Kích thước', en: 'Size' }, admin: { width: '33%' } },
                    { name: 'color', type: 'text', localized: true, label: { vi: 'Màu sắc', en: 'Color' }, admin: { width: '33%' } },
                    { name: 'material', type: 'text', localized: true, label: { vi: 'Chất liệu', en: 'Material' }, admin: { width: '34%' } },
                  ],
                },
                ...priceFields(),
                {
                  name: 'image',
                  type: 'upload',
                  relationTo: 'media',
                  label: { vi: 'Ảnh', en: 'Image' },
                },
                {
                  name: 'inStock',
                  type: 'checkbox',
                  defaultValue: true,
                  label: { vi: 'Còn hàng', en: 'In stock' },
                },
              ],
            },
          ],
        },
        {
          label: { vi: 'Liên kết', en: 'Relations' },
          fields: [
            {
              name: 'categories',
              type: 'relationship',
              relationTo: 'categories',
              hasMany: true,
              label: { vi: 'Danh mục', en: 'Categories' },
            },
            {
              name: 'collections',
              type: 'relationship',
              relationTo: 'product-collections',
              hasMany: true,
              label: { vi: 'Bộ sưu tập', en: 'Collections' },
            },
            {
              name: 'relatedProducts',
              type: 'relationship',
              relationTo: 'products',
              hasMany: true,
              label: { vi: 'Sản phẩm liên quan', en: 'Related products' },
              filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
            },
          ],
        },
        {
          label: 'SEO',
          fields: [seoGroup],
        },
      ],
    },
  ],
  hooks: {
    afterChange: [auditAfterChange],
    afterDelete: [auditAfterDelete],
  },
};
