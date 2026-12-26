import { validateProduct } from '../hooks/productValidation';
import { type EditorProduct, validateVariantCode } from '../components/productEditor/model';
import { moneyComponents } from '../fields/money';
import type { CollectionConfig, Field } from 'payload';
import { adminFieldOnly, isAdmin, isLoggedIn, publishedOrLoggedIn } from '../access';
import { auditAfterChange, auditAfterDelete } from '../hooks/auditLog';
import { seoGroup, slugField } from '../fields/slug';
import { productDerivedBeforeChange } from '../hooks/productDerived';
import { productQuickUpdateEndpoint } from '../products/quickUpdate';
import { COLORS, MATERIALS, payloadOptions } from '../../lib/catalog/facets';

import { previewUrl } from '../blocks/shared';

// Xem trước: mở đúng ngôn ngữ đang sửa trong admin (English → /en/products/<slug>).
const productPath = (slug: unknown) => `/san-pham/${typeof slug === 'string' ? slug : ''}`;

// Giá chỉ admin được tạo/sửa (Sale không đổi giá).
const priceAccess = { create: adminFieldOnly, update: adminFieldOnly };

// Tồn kho (số lượng). Để trống = không theo dõi số lượng (chỉ dựa vào tình trạng / cờ "Còn hàng").
// Đơn đặt trên website tự trừ tồn kho trong transaction (xem src/lib/checkout/inventory.ts).
const stockField = (description: { vi: string; en: string }): Field => ({
  name: 'stock',
  type: 'number',
  min: 0,
  label: { vi: 'Tồn kho', en: 'Stock' },
  access: priceAccess,
  admin: { description, step: 1 },
  validate: (value: unknown) =>
    value === null || value === undefined || (Number.isInteger(value) && (value as number) >= 0) || 'Tồn kho phải là số nguyên ≥ 0',
});

// Kích thước có cấu trúc (cm) để lọc theo nhóm kích thước. Chuỗi hiển thị chi tiết vẫn ở "Thông số" / "Kích thước".
const dimensionFields = (indexLength = false): Field => ({
  type: 'row',
  fields: [
    { name: 'lengthCm', type: 'number', min: 0, index: indexLength, label: { vi: 'Dài (cm)', en: 'Length (cm)' }, admin: { width: '33%', step: 1 } },
    { name: 'widthCm', type: 'number', min: 0, label: { vi: 'Rộng / sâu (cm)', en: 'Width / depth (cm)' }, admin: { width: '33%', step: 1 } },
    { name: 'heightCm', type: 'number', min: 0, label: { vi: 'Cao (cm)', en: 'Height (cm)' }, admin: { width: '34%', step: 1 } },
  ],
});

// Field tính tự động khi lưu (hook productDerived) → lọc / sắp xếp bằng SQL có index. Ẩn trong form.
const derivedFields: Field[] = [
  { name: 'priceMin', type: 'number', index: true, admin: { hidden: true } },
  { name: 'priceMax', type: 'number', index: true, admin: { hidden: true } },
  { name: 'hasPrice', type: 'checkbox', index: true, admin: { hidden: true } },
  { name: 'inStockAny', type: 'checkbox', index: true, admin: { hidden: true } },
  // Sắp xếp "Hàng mới" (nhãn Mới về lên đầu) / "Giảm giá" (đang giảm giá lên đầu).
  { name: 'isNew', type: 'checkbox', index: true, admin: { hidden: true } },
  { name: 'onSale', type: 'checkbox', index: true, admin: { hidden: true } },
  { name: 'searchText', type: 'text', admin: { hidden: true } },
];

const editor = '/payload/components/productEditor';
const productMoney = { ...moneyComponents, Field: `${editor}/Pricing#ProductMoney` };
const priceFields = (variant = false): Field[] => [
  {
    type: 'row',
    fields: [
      {
        name: 'price',
        type: 'number',
        min: 0,
        label: { vi: 'Giá (VNĐ)', en: 'Price (VND)' },
        access: priceAccess,
        admin: { components: productMoney, width: '50%', description: variant ? undefined : { vi: 'Giá phải lớn hơn 0 nếu chưa có giá cho từng biến thể.', en: 'Enter a positive price unless all variants are priced.' } },
      },
      {
        name: 'salePrice',
        type: 'number',
        min: 0,
        label: { vi: 'Giá khuyến mãi (VNĐ)', en: 'Sale price (VND)' },
        access: priceAccess,
        admin: { components: productMoney, width: '50%' },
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
    defaultColumns: ['featuredImage', 'name', 'code', 'priceType', 'price', 'availability', '_status'],
    listSearchableFields: ['name', 'code'],
    components: {
      beforeList: ['/payload/components/ProductImportHelp#ProductImportBar'],
      // Trang danh sách dạng lưới/danh sách ảnh + panel chi tiết; chế độ "Bảng" vẫn là list view gốc.
      views: { list: { Component: '/payload/components/products/ProductsListView#ProductsListView' } },
    },
    preview: (doc, { locale }) => previewUrl(productPath(doc?.slug), locale),
    livePreview: {
      url: ({ data, locale }) => previewUrl(productPath(data?.slug), locale?.code),
    },
  },
  defaultSort: 'sortOrder',
  versions: {
    // validate: bản nháp cũng phải hợp lệ (có tên, mã…). Nhờ vậy mở "Thêm sản phẩm" KHÔNG tự tạo bản nháp rỗng
    // ("(Chưa có tên)" trong danh sách) – Payload chỉ tạo sẵn bản nháp khi autosave bật mà không kiểm tra hợp lệ.
    // Tự lưu vẫn chạy khi dữ liệu đã hợp lệ.
    drafts: { autosave: { interval: 1500 }, validate: true },
    maxPerDoc: 30,
  },
  trash: true,
  // Sửa nhanh từ trang danh sách mà không làm mất / lộ bản nháp đang dở (src/payload/products/quickUpdate.ts).
  endpoints: [productQuickUpdateEndpoint],
  // Sửa nội dung sản phẩm (ảnh, mô tả, danh mục…): mọi tài khoản đăng nhập (Quản trị + Nhân viên bán hàng).
  // Giá / giá KM / tồn kho vẫn chỉ Quản trị (priceAccess ở cấp field); tạo mới + xoá: chỉ Quản trị.
  access: {
    read: publishedOrLoggedIn,
    create: isAdmin,
    update: isLoggedIn,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'publishChecklist',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: `${editor}/Checklist#Checklist` } },
    },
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
      name: 'bestSeller',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: { vi: 'Bán chạy', en: 'Best seller' },
      admin: {
        position: 'sidebar',
        description: { vi: 'Đánh dấu để sản phẩm đứng đầu khi khách chọn "Bán chạy" (menu Sản phẩm / sắp xếp).', en: 'Shown first when customers pick "Best sellers".' },
      },
    },
    ...derivedFields,
    {
      type: 'tabs',
      admin: { className: 'product-editor-tabs' },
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
            {
              name: 'code',
              type: 'text',
              required: true,
              unique: true,
              index: true,
              label: { vi: 'Mã sản phẩm', en: 'Product code' },
              admin: { description: { vi: 'VD: C815C', en: 'E.g. C815C' } },
            },
            {
              name: 'featuredImage',
              type: 'upload',
              relationTo: 'media',
              label: { vi: 'Ảnh đại diện *', en: 'Featured image *' },
              admin: { description: { vi: 'Một ảnh chính, bắt buộc khi xuất bản. Thêm ảnh phụ ở tab Hình ảnh & video.', en: 'One main image, required for publishing.' } },
            },
            {
              name: 'priceType',
              type: 'radio',
              index: true,
              label: { vi: 'Kiểu giá', en: 'Price type' },
              access: priceAccess,
              options: [
                { value: 'fixed', label: { vi: 'Giá cụ thể', en: 'Fixed price' } },
                { value: 'range', label: { vi: 'Khoảng giá', en: 'Price range' } },
                { value: 'contact', label: { vi: 'Liên hệ', en: 'Contact' } },
              ],
              admin: { layout: 'horizontal', components: { Field: `${editor}/Pricing#PriceTypeField` } },
            },
            ...priceFields(),
            {
              type: 'row',
              fields: [
                { name: 'priceFrom', type: 'number', min: 0, access: priceAccess, label: { vi: 'Giá từ (VNĐ)', en: 'From (VND)' }, admin: { components: productMoney, width: '50%' } },
                { name: 'priceTo', type: 'number', min: 0, access: priceAccess, label: { vi: 'Giá đến (VNĐ)', en: 'To (VND)' }, admin: { components: productMoney, width: '50%' } },
              ],
            },
            { name: 'pricePreview', type: 'ui', admin: { components: { Field: `${editor}/Pricing#PricePreview` } } },
            stockField({
              vi: 'Số lượng còn bán trên web (sản phẩm không có biến thể). Để trống = không giới hạn. Đơn web tự trừ.',
              en: 'Units available online (products without variants). Empty = unlimited. Web orders deduct automatically.',
            }),
            {
              name: 'categories',
              type: 'relationship',
              relationTo: 'categories',
              hasMany: true,
              label: { vi: 'Danh mục', en: 'Categories' },
              admin: { components: { Field: `${editor}/Categories#CategoryPicker` } },
            },
            {
              name: 'primaryCategory',
              filterOptions: ({ data }) => data?.categories?.length ? { id: { in: data.categories } } : false,
              type: 'relationship',
              relationTo: 'categories',
              label: { vi: 'Danh mục chính', en: 'Primary category' },
            },
            {
              name: 'rooms',
              type: 'select',
              hasMany: true,
              label: { vi: 'Phòng', en: 'Rooms' },
              options: [
                { value: 'phong-khach', label: { vi: 'Phòng khách', en: 'Living room' } },
                { value: 'phong-an', label: { vi: 'Phòng ăn', en: 'Dining room' } },
                { value: 'phong-ngu', label: { vi: 'Phòng ngủ', en: 'Bedroom' } },
                { value: 'phong-lam-viec', label: { vi: 'Phòng làm việc', en: 'Home office' } },
                { value: 'phong-tho', label: { vi: 'Phòng thờ', en: 'Worship room' } },
              ],
            },
            {
              name: 'styles',
              type: 'select',
              hasMany: true,
              label: { vi: 'Phong cách', en: 'Styles' },
              options: [
                { value: 'duong-dai', label: { vi: 'Đương đại', en: 'Contemporary' } },
                { value: 'moc-mac', label: { vi: 'Mộc mạc', en: 'Rustic' } },
                { value: 'toi-gian', label: { vi: 'Tối giản', en: 'Minimalist' } },
              ],
              admin: {
                description: {
                  vi: 'Chọn phong cách để hiển thị sản phẩm trên trang tương ứng. Để trống sẽ dùng danh sách mã sản phẩm cũ.',
                  en: 'Choose the styles this product appears under. Leave blank to use the legacy product code list.',
                },
              },
            },
            {
              name: 'collections',
              type: 'relationship',
              relationTo: 'product-collections',
              hasMany: true,
              label: { vi: 'Bộ sưu tập', en: 'Collections' },
            },
            {
              name: 'material',
              type: 'text',
              localized: true,
              label: { vi: 'Chất liệu', en: 'Material' },
            },
            {
              name: 'materials',
              type: 'select',
              hasMany: true,
              options: payloadOptions(MATERIALS),
              label: { vi: 'Chất liệu (bộ lọc)', en: 'Materials (filter)' },
              admin: { description: { vi: 'Chọn một hoặc nhiều – dùng cho bộ lọc trên website.', en: 'Pick one or more – used by website filters.' } },
            },
            {
              name: 'colors',
              type: 'select',
              hasMany: true,
              options: payloadOptions(COLORS),
              label: { vi: 'Nhóm màu (bộ lọc)', en: 'Colours (filter)' },
            },
            dimensionFields(true),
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
              name: 'gallery',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              label: { vi: 'Bộ ảnh', en: 'Gallery' },
              admin: { description: { vi: 'Các ảnh phụ trong trang chi tiết sản phẩm.', en: 'Additional images on the product page.' } },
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
            { name: 'variantTable', type: 'ui', admin: { components: { Field: `${editor}/Variants#VariantTable` } } },
            {
              name: 'variants',
              type: 'array',
              label: { vi: 'Biến thể', en: 'Variants' },
              labels: {
                singular: { vi: 'Biến thể', en: 'Variant' },
                plural: { vi: 'Biến thể', en: 'Variants' },
              },
              admin: { initCollapsed: true, components: { RowLabel: `${editor}/Variants#VariantLabel` } },
              fields: [
                {
                  name: 'code',
                  type: 'text',
                  required: true,
                  validate: (value: string | null | undefined, { data }: { data: unknown }) =>
                    validateVariantCode(value, (data as EditorProduct)?.variants),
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
                {
                  type: 'row',
                  fields: [
                    { name: 'materialType', type: 'select', options: payloadOptions(MATERIALS), label: { vi: 'Chất liệu (bộ lọc)', en: 'Material (filter)' }, admin: { width: '50%' } },
                    { name: 'colorFamily', type: 'select', options: payloadOptions(COLORS), label: { vi: 'Nhóm màu (bộ lọc)', en: 'Colour (filter)' }, admin: { width: '50%' } },
                  ],
                },
                dimensionFields(),
                ...priceFields(true),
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
                stockField({
                  vi: 'Số lượng của biến thể này. Để trống = không giới hạn. Đơn web tự trừ.',
                  en: 'Units of this variant. Empty = unlimited. Web orders deduct automatically.',
                }),
              ],
            },
          ],
        },
        {
          label: { vi: 'Liên kết', en: 'Relations' },
          fields: [
            {
              name: 'relatedProducts',
              type: 'relationship',
              relationTo: 'products',
              hasMany: true,
              label: { vi: 'Sản phẩm liên quan', en: 'Related products' },
              admin: {
                description: {
                  vi: 'Hiện ở trang chi tiết theo đúng thứ tự này. Để trống = website tự gợi ý (cùng danh mục, bộ sưu tập, chất liệu, giá gần; bỏ sản phẩm hết hàng).',
                  en: 'Shown on the product page in this order. Empty = suggested automatically (same category, collection, material, similar price; out-of-stock excluded).',
                },
              },
              filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
            },
          ],
        },
        {
          label: { vi: 'Nâng cao', en: 'Advanced' },
          fields: [
            { ...slugField('name'), admin: { description: 'Để trống sẽ tự sinh từ tên sản phẩm.' } } as Field,
            {
              name: 'sortOrder',
              type: 'number',
              defaultValue: 0,
              index: true,
              label: { vi: 'Thứ tự sắp xếp', en: 'Sort order' },
            },
            {
              name: 'popularity',
              type: 'number',
              defaultValue: 0,
              index: true,
              label: { vi: 'Đã bán trên web', en: 'Sold online' },
              admin: {
                readOnly: true,
                description: { vi: 'Tự cộng khi có đơn web; dùng cho sắp xếp "Phổ biến".', en: 'Increments with web orders; used for "Most popular" sorting.' },
              },
            },
            seoGroup,
          ],
        },
      ],
    },
  ],
  hooks: {
    beforeChange: [validateProduct, productDerivedBeforeChange],
    afterChange: [auditAfterChange],
    afterDelete: [auditAfterDelete],
  },
};
