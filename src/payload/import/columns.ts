export type ColumnKey =
  | 'code'
  | 'name'
  | 'nameEn'
  | 'priceType'
  | 'priceFrom'
  | 'priceTo'
  | 'rooms'
  | 'price'
  | 'salePrice'
  | 'material'
  | 'materials'
  | 'colors'
  | 'lengthCm'
  | 'widthCm'
  | 'heightCm'
  | 'shortDescription'
  | 'categories'
  | 'collections'
  | 'availability'
  | 'featured'
  | 'sortOrder'
  | 'specs'
  | 'images'
  | 'videoUrl';

type Column = { key: ColumnKey; header: string; width: number; required?: boolean; note: string; example: string };

// Thứ tự cột của file mẫu. Khi đọc, cột được nhận theo TIÊU ĐỀ (không phụ thuộc thứ tự).
export const COLUMNS: Column[] = [
  { key: 'code', header: 'Mã sản phẩm', width: 16, required: true, note: 'Bắt buộc, duy nhất. Trùng mã đã có = cập nhật sản phẩm đó.', example: 'C815C' },
  { key: 'name', header: 'Tên sản phẩm', width: 32, required: true, note: 'Bắt buộc khi tạo mới (tiếng Việt).', example: 'Ghế ăn gỗ sồi' },
  { key: 'nameEn', header: 'Tên tiếng Anh', width: 26, note: 'Không bắt buộc.', example: 'Oak dining chair' },
  { key: 'priceType', header: 'KieuGia', width: 18, note: 'Giá cụ thể (fixed), Khoảng giá (range) hoặc Liên hệ (contact). Để trống khi cập nhật để giữ kiểu giá hiện tại.', example: 'Giá cụ thể' },
  { key: 'price', header: 'Giá (VNĐ)', width: 16, note: 'Giá cụ thể phải lớn hơn 0. Tạo mới không nhập kiểu và giá = Liên hệ.', example: '12500000' },
  { key: 'salePrice', header: 'Giá khuyến mãi (VNĐ)', width: 18, note: 'Không bắt buộc. Phải lớn hơn 0 và nhỏ hơn giá gốc.', example: '' },
  { key: 'priceFrom', header: 'GiaTu', width: 16, note: 'Giá từ (VNĐ) của khoảng giá. Bỏ trống nếu có giá biến thể.', example: '' },
  { key: 'priceTo', header: 'GiaDen', width: 16, note: 'Giá đến (VNĐ) phải lớn hơn giá từ. Bỏ trống nếu có giá biến thể.', example: '' },
  { key: 'material', header: 'Chất liệu', width: 20, note: 'Không bắt buộc.', example: 'Gỗ sồi tự nhiên' },
  { key: 'materials', header: 'Nhóm chất liệu (bộ lọc)', width: 24, note: 'Giá trị trong cột "Nhóm chất liệu" của sheet DanhMuc, cách nhau dấu phẩy. Dùng cho bộ lọc trên web.', example: 'Gỗ sồi, Vải bọc' },
  { key: 'colors', header: 'Nhóm màu (bộ lọc)', width: 22, note: 'Giá trị trong cột "Nhóm màu" của sheet DanhMuc, cách nhau dấu phẩy.', example: 'Màu gỗ tự nhiên' },
  { key: 'lengthCm', header: 'Dài (cm)', width: 10, note: 'Số (cm). Dùng cho bộ lọc kích thước.', example: '45' },
  { key: 'widthCm', header: 'Rộng (cm)', width: 10, note: 'Số (cm), chiều rộng / sâu.', example: '52' },
  { key: 'heightCm', header: 'Cao (cm)', width: 10, note: 'Số (cm).', example: '80' },
  { key: 'shortDescription', header: 'Mô tả ngắn', width: 40, note: 'Không bắt buộc.', example: 'Ghế ăn tựa lưng cong, đệm vải.' },
  { key: 'categories', header: 'Danh mục', width: 22, note: 'Slug hoặc tên danh mục ĐÃ CÓ (xem sheet DanhMuc). Nhiều giá trị cách nhau dấu phẩy.', example: 'ghe-an' },
  { key: 'rooms', header: 'Phong', width: 30, note: 'Tên phòng hoặc slug trong sheet DanhMuc. Nhiều phòng cách nhau dấu phẩy.', example: 'Phòng ăn, phong-khach' },
  { key: 'collections', header: 'Bộ sưu tập', width: 22, note: 'Slug hoặc tên bộ sưu tập đã có, cách nhau dấu phẩy.', example: '' },
  { key: 'availability', header: 'Tình trạng', width: 20, note: 'Có sẵn | Mới về | Đặt làm. Trống khi tạo mới = Có sẵn.', example: 'Có sẵn' },
  { key: 'featured', header: 'Nổi bật', width: 10, note: 'Có / Không.', example: 'Không' },
  { key: 'sortOrder', header: 'Thứ tự', width: 10, note: 'Số nguyên, nhỏ hiện trước.', example: '10' },
  { key: 'specs', header: 'Thông số', width: 40, note: 'Dạng "Tên: Giá trị", mỗi thông số cách nhau dấu ; hoặc xuống dòng.', example: 'Kích thước: 45 x 52 x 80 cm; Hoàn thiện: Sơn PU' },
  { key: 'images', header: 'Ảnh', width: 30, note: 'Tên file ảnh đã có trong Thư viện media, cách nhau dấu phẩy. Ảnh đầu = ảnh đại diện, còn lại = bộ ảnh.', example: 'ghe-an-1.webp, ghe-an-2.webp' },
  { key: 'videoUrl', header: 'Link video YouTube', width: 30, note: 'Không bắt buộc.', example: '' },
];
