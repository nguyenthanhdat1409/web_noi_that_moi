# Plan: Cập nhật giao diện site theo chỉnh sửa Figma của Đạt (17/12/2026)

Spec: file Figma "Linh's Furniture – Wireframe" (key koVOR36lzJSdF6f68s0gzm), trang `02 Hi-fi` + `00 Components`.
Phạm vi = những gì Đạt sửa từ bản 15/12 13:56 đến bản 17/12 09:14 (so bằng lịch sử phiên bản).
Ảnh tham chiếu Figma: /mnt/project-files/figma-dat/*.png

## Global Constraints
- Chỉ sửa frontend khách (src/components/**, src/app/(frontend)/**). Không đụng Payload schema, API, admin (src/app/(payload)).
- Dùng token CSS có sẵn trong src/app/(frontend)/globals.css (--ink #231C17, --wood #2E241D, --bg #FBF8F3, --line #E7DED0, --muted #6A5D50, --terra). Màu chữ top bar mới #F1E6D6 → thêm token `--topbar-text: #F1E6D6`.
- Không xoá chức năng (hover-intent, mega menu, aria, ngôn ngữ, giỏ hàng). Chỉ đổi bố cục / style.
- Giữ logo ảnh /images/logo.png (Figma dùng chữ làm placeholder).
- Desktop ≥1024px, mobile <1024px như hiện tại. Kiểm tra 390, 768, 1440.
- Mỗi task: `npm run typecheck` và `npm run lint` phải sạch; commit tiếng Việt.

## Task 1: Header + top bar (desktop & mobile) + nền lớp phủ
Figma Header/Desktop/Hi-fi:
- Top bar cao 36px, nền var(--wood) #2E241D, chữ #F1E6D6 12px. Trái: dòng khuyến mãi (Regular). Phải: "0902 317 767 · EN" (Medium) — link gọi điện + nút đổi ngôn ngữ chuyển từ header lên đây. Padding ngang theo .wrap.
- Main bar: 2 hàng, căn giữa, padding 24px trên/dưới, gap 16px: hàng 1 logo giữa; hàng 2 nav 5 mục gap 36px, chữ 15px Medium, không mũi tên xổ (ẩn icon chevron, giữ aria-expanded). Cụm icon search / heart / bag (20px, gap 22px) đặt tuyệt đối bên phải, ngang hàng logo. Viền dưới 1px var(--line).
- Header dính (sticky) vẫn hoạt động; --header-h tự đo.
Figma Header/Mobile/Hi-fi:
- Top bar 36px nền tối, chữ căn giữa, ẩn số điện thoại/EN.
- Main bar 56px: trái [menu 22px, search 20px] gap 16; giữa logo; phải [heart, bag] gap 16.
Lớp phủ: nền mega menu (.mega), gợi ý tìm kiếm, giỏ hàng mini (drawer) đổi từ #fff sang var(--bg).

## Task 2: Nút phụ → link chữ gạch chân
Figma "Button/…" (Chỉ đường, Xem thêm sản phẩm, Xem tất cả hàng mới, Đặt lịch xem tại showroom, Chat Zalo, Về trang chủ, Xem tất cả sản phẩm, Xoá lọc, Xem giỏ hàng, Gọi/Chỉ đường ở footer mobile):
- Bỏ viền, bo góc 0, nền trong suốt. Chữ 13px Be Vietnam Pro Medium, IN HOA, letter-spacing 0.18em, gạch chân (text-decoration underline, offset ~4px), màu var(--ink). Icon (nếu có) 18px gap 8px. Padding 14px 16px (desktop), cao ~46px; trên mobile nút full-width vẫn full-width.
- Áp vào class nút phụ dùng chung (.btn-ghost và các biến thể viền tương đương). Nút chính (nền màu) giữ nguyên.

## Task 3: Ô nhập / select / thanh tìm kiếm → kiểu gạch chân
Figma Row/Select/Search (form liên hệ, đặt lịch modal/sheet, thanh toán, 404, trang tìm kiếm, gợi ý tìm kiếm):
- Bỏ nền trắng, bỏ viền 4 cạnh, bo góc 0, padding ngang 0; chỉ viền dưới 1px var(--ink). Chữ placeholder var(--muted) 14px.
- Select "Sắp xếp": cùng kiểu, chữ 14px Medium + icon xuống 16px, căn hai đầu.
- Thanh tìm kiếm trang /tim-kiem: cao 64px (mobile 52px), icon 22px, chữ 20px Medium, viền dưới 1px ink, không nền.
- Textarea giữ cao hiện tại, cũng chỉ viền dưới.
- Focus: viền dưới đổi màu var(--terra) (không mất focus-visible).

## Task 4: Chip lọc → chữ thường, mục đang chọn gạch chân
Figma Chip/* (bộ lọc bottom sheet, mega menu "Hàng mới/Bán chạy/Giảm giá"):
- Bỏ viền + nền + bo tròn; padding 8px 0; gap giữa chip 20px (mega menu 24px). Chữ 13px Medium var(--ink).
- Chip đang chọn ([aria-pressed=true] / active): không đổi nền; viền dưới 1px var(--ink), chữ var(--ink).
- Không áp cho chip chọn ngày/giờ trong form đặt lịch (.chip-day/.chip-slot) — Figma không đổi.

## Task 5: Thẻ sản phẩm, hộp trạng thái trống, footer
- Product card: ảnh bo góc 0 (Figma r10 → 0); nút yêu thích 32px không nền trắng (trong suốt), icon 16px.
- Hộp trạng thái trống (giỏ trống, yêu thích trống, tìm kiếm không có kết quả): bỏ nền trắng + viền + bo góc 12px; giữ padding/căn giữa.
- Footer: dòng pháp lý (công ty · MST · ©) một dòng; ẩn ô ảnh/huy hiệu ở hàng dưới cùng nếu có. Footer mobile: "Gọi" / "Chỉ đường" theo kiểu Task 2 (13px Medium in hoa gạch chân, không viền), gap 24px.
