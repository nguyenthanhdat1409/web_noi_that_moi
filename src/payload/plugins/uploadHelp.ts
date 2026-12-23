import type { Field, Plugin } from 'payload';
import { imageGuide } from '../../lib/roomImagesGuide';

const help = '/payload/components/admin/UploadHelp#UploadHelp';

function enhance(fields: Field[], scope: string): Field[] {
  return fields.map((field): Field => {
    if (field.type === 'tabs') {
      return { ...field, tabs: field.tabs.map(tab => ({ ...tab, fields: enhance(tab.fields, scope) })) };
    }
    if (field.type === 'blocks') {
      return { ...field, blocks: field.blocks.map(block => ({ ...block, fields: enhance(block.fields, block.slug) })) };
    }
    if ('fields' in field && Array.isArray(field.fields)) {
      const childScope = 'name' in field && field.name === 'seo' ? 'seo' : scope;
      return { ...field, fields: enhance(field.fields, childScope) } as Field;
    }
    if (field.type !== 'upload' || field.relationTo !== 'media' || field.name === 'video' || field.name === 'transferProof') return field;
    const components = field.admin?.components;
    const guide = imageGuide(scope, field.name);
    return {
      ...field,
      admin: {
        ...field.admin,
        components: {
          ...components,
          afterInput: [...(components?.afterInput ?? []), { path: help, clientProps: { guide } }],
        },
      },
    };
  });
}

export const uploadHelp: Plugin = config => ({
  ...config,
  collections: config.collections?.map(c => ({ ...c, fields: enhance(c.fields, c.slug) })),
  globals: config.globals?.map(g => ({ ...g, fields: enhance(g.fields, g.slug) })),
});
