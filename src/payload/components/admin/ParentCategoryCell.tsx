import type { DefaultServerCellComponentProps, Payload } from 'payload';
import React, { cache } from 'react';

// Ô "Danh mục cha" trong danh sách Danh mục: trống = nhóm cấp 1 (cột tiêu đề của menu Sản phẩm),
// thay cho chữ mặc định "<Không có Danh mục cha>" dễ gây hiểu nhầm là dữ liệu lỗi.
const parentTitle = cache(async (payload: Payload, id: number | string, locale?: string) => {
  try {
    const doc = await payload.findByID({ collection: 'categories', id, depth: 0, locale: locale as 'vi' | 'en' | undefined, overrideAccess: true });
    return (doc as { title?: string | null }).title || undefined;
  } catch {
    return undefined;
  }
});

export async function ParentCategoryCell({ cellData, payload, i18n }: DefaultServerCellComponentProps) {
  const vi = i18n?.language !== 'en';
  if (cellData === null || cellData === undefined || cellData === '') {
    return <span style={{ color: 'var(--theme-elevation-500)', fontStyle: 'italic' }}>{vi ? '— Nhóm cấp 1' : '— Top-level group'}</span>;
  }
  if (typeof cellData === 'object' && (cellData as { title?: string }).title) return <span>{(cellData as { title: string }).title}</span>;
  const id = typeof cellData === 'object' ? (cellData as { id?: number | string }).id : (cellData as number | string);
  if (id === undefined) return null;
  const title = await parentTitle(payload, id, i18n?.language);
  return <span>{title ?? `#${id}`}</span>;
}

export default ParentCategoryCell;
