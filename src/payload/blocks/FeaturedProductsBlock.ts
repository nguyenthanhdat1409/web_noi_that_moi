import type { Block } from 'payload';
import { linkGroup, sectionHeadFields } from './shared';

// Sản phẩm nổi bật theo tab (Nổi bật / Mới về / Có sẵn tại showroom),
// hoặc "Sản phẩm mới" tự động: mọi sản phẩm có nhãn "Mới về", mới nhất trước.
export const FeaturedProductsBlock: Block = {
  slug: 'featuredProducts',
  interfaceName: 'FeaturedProductsBlock',
  labels: { singular: { vi: 'Sản phẩm nổi bật (tab)', en: 'Featured products' }, plural: { vi: 'Sản phẩm nổi bật', en: 'Featured products' } },
  fields: [
    ...sectionHeadFields,
    linkGroup('viewAll', { vi: 'Liên kết "Xem tất cả"', en: '"View all" link' }),
    {
      name: 'source',
      type: 'select',
      defaultValue: 'manual',
      label: { vi: 'Nguồn sản phẩm', en: 'Product source' },
      options: [
        { value: 'manual', label: { vi: 'Chọn tay theo tab', en: 'Hand-picked tabs' } },
        { value: 'new', label: { vi: 'Tự động: sản phẩm "Mới về" (mới nhất trước)', en: 'Automatic: "New arrivals" (newest first)' } },
      ],
      admin: {
        description: {
          vi: '"Tự động": lấy tối đa 8 sản phẩm đã xuất bản có tình trạng "Mới về"; để trống "Xem tất cả" → /san-pham?avail=new.',
          en: '"Automatic": up to 8 published products marked "New arrivals"; empty "View all" → /san-pham?avail=new.',
        },
      },
    },
    {
      name: 'tabs',
      type: 'array',
      admin: { condition: (_: unknown, sibling: { source?: string }) => sibling?.source !== 'new' },
      label: { vi: 'Tab', en: 'Tabs' },
      labels: { singular: { vi: 'Tab', en: 'Tab' }, plural: { vi: 'Tab', en: 'Tabs' } },
      fields: [
        { name: 'label', type: 'text', localized: true, required: true, label: { vi: 'Tên tab', en: 'Label' } },
        {
          name: 'products',
          type: 'relationship',
          relationTo: 'products',
          hasMany: true,
          label: { vi: 'Sản phẩm (theo thứ tự)', en: 'Products (in order)' },
        },
      ],
    },
  ],
};
