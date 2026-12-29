import type { Field, GlobalConfig, UploadField } from 'payload';
import { anyone, isAdmin } from '../access';
import { auditGlobalAfterChange } from '../hooks/auditLog';

// Ảnh 6 khối phòng (5 phòng + Mền gối nhung), mỗi khối một bộ cho web tiếng Việt và một bộ cho web tiếng Anh: một chỗ riêng, dễ tìm trong admin (Cấu hình web → Ảnh loại phòng).
// Dùng cho menu "Theo phòng", ô "Chọn theo phòng" ở trang chủ và ảnh đầu trang phòng (src/lib/cms.ts → getNavigationData).
// Trước đây ảnh nằm trong Menu điều hướng → "Phòng: ảnh & danh mục"; migration 20261217_room_images chép ảnh cũ sang đây.

// Đường dẫn phòng ↔ field: src/lib/roomImageFields.ts.

const image = (name: string, vi: string, en: string): UploadField => ({
  name,
  type: 'upload',
  relationTo: 'media',
  filterOptions: { mimeType: { like: 'image/' } },
  label: { vi, en },
  admin: { width: '33.33%' },
});

const ROOMS = [
  ['phongKhach', 'Phòng khách', 'Living room'],
  ['phongNgu', 'Phòng ngủ', 'Bedroom'],
  ['phongAn', 'Phòng ăn', 'Dining room'],
  ['phongLamViec', 'Phòng làm việc', 'Home office'],
  ['phongTho', 'Decor', 'Altar room'],
  ['menGoiNhung', 'Mền gối nhung', 'Velvet bedding'],
] as const;

// Keep the original field as the desktop cover so existing uploads survive the upgrade.
const room = (name: string, vi: string, en: string): Field => ({
  type: 'row',
  fields: [
    image(name, vi + ' · Máy tính', en + ' · Desktop'),
    image(name + 'Mobile', vi + ' · Điện thoại', en + ' · Mobile'),
    image(name + 'Card', vi + ' · Thẻ trang chủ', en + ' · Home tile'),
  ],
});

export const RoomImages: GlobalConfig = {
  slug: 'room-images',
  label: { vi: 'Ảnh loại phòng', en: 'Room images' },
  admin: {
    group: { vi: 'Cấu hình web', en: 'Site config' },
    description: {
      vi: 'Dùng ảnh ngang. Nếu ảnh có chữ, đặt chữ gần giữa ảnh vì mép có thể bị cắt. Có thể dùng ảnh gốc 2400 × 1350 px, giữ chủ thể trong vùng giữa 2400 × 1100 px. Nếu không có ảnh riêng, điện thoại và thẻ trang chủ dùng bìa máy tính. Chọn điểm lấy nét trong từng ảnh. Thay đổi ảnh dùng chung sẽ áp dụng ở mọi nơi sử dụng ảnh đó.',
      en: 'Use landscape images. Keep any text near the centre, as edges may be cropped. For a 2400 × 1350 px source, keep the subject inside the central 2400 × 1100 px. Mobile and home tiles default to the desktop cover. Set the focal point on each image. Edits to shared media apply everywhere it is used.',
    },
  },
  access: { read: anyone, update: isAdmin },
  hooks: { afterChange: [auditGlobalAfterChange] },
  fields: [
    // Chọn ảnh theo ngôn ngữ: localizeRoomImages (src/lib/roomImages.ts). Field gốc = tiếng Anh, field "Vi" = tiếng Việt.
    {
      type: 'collapsible',
      label: { vi: 'Ảnh khi web hiển thị tiếng Việt', en: 'Images for the Vietnamese site' },
      admin: { description: { vi: 'Phòng nào chưa có ảnh ở đây sẽ dùng tạm ảnh của phần tiếng Anh bên dưới.', en: 'Rooms without an image here use the English set below.' } },
      fields: ROOMS.map(([name, vi, en]) => room(name + 'Vi', vi, en)),
    },
    {
      type: 'collapsible',
      label: { vi: 'Ảnh khi web hiển thị tiếng Anh', en: 'Images for the English site' },
      fields: ROOMS.map(([name, vi, en]) => room(name, vi, en)),
    },
  ],
};
