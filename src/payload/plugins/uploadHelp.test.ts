import { describe, expect, it } from 'vitest';
import type { Config, UploadField } from 'payload';
import { uploadHelp } from './uploadHelp';
import { guides, imageGuide, imageWarnings } from '../../lib/roomImagesGuide';

describe('upload help', () => {
  it('preserves existing help, handles nested forms and skips video', async () => {
    const field: UploadField = { name: 'image', type: 'upload', relationTo: 'media', admin: { description: 'keep' } };
    const input: Config = {
      secret: '', db: {} as Config['db'],
      globals: [{ slug: 'homepage', fields: [
        { type: 'blocks', name: 'layout', blocks: [{ slug: 'hero', fields: [
          { type: 'array', name: 'slides', fields: [field] },
        ] }] },
      ] }],
      collections: [{ slug: 'products', fields: [{ type: 'tabs', tabs: [
        { label: 'Photos', fields: [field, { ...field, name: 'video' }] },
      ] }] }],
    };
    const result = await uploadHelp(input);
    expect(result.globals?.[0].fields).toMatchObject([{ blocks: [{ fields: [{ fields: [{
      admin: { description: 'keep', components: { afterInput: [{ clientProps: { guide: 'hero' } }] } },
    }] }] }] }]);
    expect(result.collections?.[0].fields).toMatchObject([{ tabs: [{ fields: [
      { admin: { components: { afterInput: [{ clientProps: { guide: 'product' } }] } } }, { ...field, name: 'video' },
    ] }] }]);
    expect(field.admin?.components).toBeUndefined();
  });

  it('selects guides by placement', () => {
    expect(['phongTho', 'phongThoMobile', 'phongThoCard'].map(k => imageGuide('room-images', k))).toEqual(['desktop', 'mobile', 'tile']);
    expect(imageGuide('homepage', 'showroomImage')).toBe('showroom');
    expect(guides.product.slice(2)).toEqual([1600, 2000]);
  });

  it('warns for portrait, ratio, resolution and file size without blocking uploads', () => {
    expect(imageWarnings('desktop', 754, 1006, 3000000, true)).toHaveLength(4);
    expect(imageWarnings('product', 1600, 2000, 300000, false)).toEqual([]);
    expect(imageWarnings('tile', 900, 674, 0, false)).toEqual(['Ảnh nhỏ hơn khuyến nghị']);
  });
});
