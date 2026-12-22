import type { GlobalConfig } from 'payload';
import { anyone, isAdmin } from '../access';
import { homeBlocks } from '../blocks';
import { previewUrl } from '../blocks/shared';
import { seoGroup } from '../fields/slug';
import { auditGlobalAfterChange } from '../hooks/auditLog';

// Trang chủ dựng theo khối.
export const Homepage: GlobalConfig = {
  slug: 'homepage',
  label: { vi: 'Trang chủ', en: 'Homepage' },
  admin: {
    group: { vi: 'Nội dung', en: 'Content' },
    preview: (_doc, { locale }) => previewUrl('/', locale),
    livePreview: { url: ({ locale }) => previewUrl('/', locale?.code) },
  },
  access: { read: anyone, update: isAdmin },
  versions: { drafts: true, max: 30 },
  hooks: { afterChange: [auditGlobalAfterChange] },
  fields: [
    { name: 'layout', type: 'blocks', blocks: homeBlocks, label: { vi: 'Các khối trang chủ', en: 'Layout' } },
    {
      name: 'showroomImage',
      type: 'upload',
      relationTo: 'media',
      filterOptions: { mimeType: { like: 'image/' } },
      label: { vi: 'Ảnh ghé showroom', en: 'Visit showroom image' },
      admin: { description: {
        vi: 'Để trống để dùng ảnh showroom trong menu Về chúng tôi.',
        en: 'Leave empty to use the showroom image from the About menu.',
      } },
    },
    { name: 'showFaq', type: 'checkbox', defaultValue: false, label: { vi: 'Hiện Hỏi đáp ở trang chủ', en: 'Show FAQ on the homepage' } },
    { name: 'questions', type: 'array', label: { vi: 'Hỏi đáp', en: 'FAQ' }, fields: [
      { name: 'q', type: 'text', localized: true, required: true, label: { vi: 'Câu hỏi', en: 'Question' } },
      { name: 'a', type: 'textarea', localized: true, required: true, label: { vi: 'Câu trả lời', en: 'Answer' } },
    ] },
    seoGroup,
  ],
};
