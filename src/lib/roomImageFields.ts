// Đường dẫn phòng → tên field trong global "Ảnh loại phòng" (src/payload/globals/RoomImages.ts).
// Đổi / thêm phòng thì sửa ở đây, trong global và viết migration mới.
export const ROOM_IMAGE_FIELDS = {
  '/phong-khach': 'phongKhach',
  '/phong-ngu': 'phongNgu',
  '/phong-an': 'phongAn',
  '/phong-lam-viec': 'phongLamViec',
  '/decor': 'phongTho',
  '/phong-tho': 'phongTho', // đường dẫn cũ, còn trong Menu điều hướng của CMS
  '/thuong-hieu/men-goi-nhung': 'menGoiNhung',
  '/bo-suu-tap/men-goi-nhung': 'menGoiNhung', // đường dẫn cũ, có thể còn trong CMS
} as const;

export type RoomImageField = (typeof ROOM_IMAGE_FIELDS)[keyof typeof ROOM_IMAGE_FIELDS];

/** Field ảnh của phòng theo đường dẫn (bỏ "/" cuối); không phải phòng → undefined. */
export const roomImageField = (href: string): RoomImageField | undefined =>
  (ROOM_IMAGE_FIELDS as Record<string, RoomImageField>)[href.replace(/\/$/, '') || '/'];
