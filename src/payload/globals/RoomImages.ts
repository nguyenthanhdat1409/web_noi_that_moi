import type { GlobalConfig, UploadField } from 'payload';
import { anyone, isAdmin } from '../access';
import { auditGlobalAfterChange } from '../hooks/auditLog';

// Ảnh 5 loại phòng: một chỗ riêng, dễ tìm trong admin (Cấu hình web → Ảnh loại phòng).
// Dùng cho menu "Theo phòng", ô "Chọn theo phòng" ở trang chủ và ảnh đầu trang phòng (src/lib/cms.ts → getNavigationData).
// Trước đây ảnh nằm trong Menu điều hướng → "Phòng: ảnh & danh mục"; migration 20261217_room_images chép ảnh cũ sang đây.

// Đường dẫn phòng ↔ field: src/lib/roomImageFields.ts.

const room = (name: string, vi: string, en: string): UploadField => ({
  name,
  type: 'upload',
  relationTo: 'media',
  label: { vi, en },
  admin: { width: '50%' },
});

export const RoomImages: GlobalConfig = {
  slug: 'room-images',
  label: { vi: 'Ảnh loại phòng', en: 'Room images' },
  admin: {
    group: { vi: 'Cấu hình web', en: 'Site config' },
    description: {
      vi: 'Ảnh hiện ở menu "Theo phòng", ô "Chọn theo phòng" trên trang chủ và ảnh đầu trang từng phòng. Thêm ảnh: "Tạo mới" (tải lên) hoặc "Chọn từ thư viện". Thay ảnh: bấm × rồi chọn ảnh khác. Để trống = khung trống. Nên dùng ảnh chụp không gian thật, khổ ngang (~4:3), rộng từ 1600px. Sau khi lưu, tải lại trang web để xem thay đổi.',
      en: 'Shown in the "Rooms" menu, the homepage "Shop by room" tiles and each room page header. Add: "Create new" (upload) or "Choose from existing". Replace: click × and pick another. Empty = empty frame. Use a real landscape room photo (~4:3), at least 1600px wide. Reload the website after saving to see your changes.',
    },
  },
  access: { read: anyone, update: isAdmin },
  hooks: { afterChange: [auditGlobalAfterChange] },
  fields: [
    {
      type: 'row',
      fields: [
        room('phongKhach', 'Phòng khách', 'Living room'),
        room('phongNgu', 'Phòng ngủ', 'Bedroom'),
      ],
    },
    {
      type: 'row',
      fields: [
        room('phongAn', 'Phòng ăn', 'Dining room'),
        room('phongLamViec', 'Phòng làm việc', 'Home office'),
      ],
    },
    {
      type: 'row',
      fields: [room('phongTho', 'Phòng thờ', 'Altar room')],
    },
  ],
};
