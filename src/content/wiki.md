# Hướng dẫn sử dụng website Linh's Furniture

Tài liệu cho chủ cửa hàng và nhân viên vận hành. Gồm 3 phần:

- **Phần A – Website**: khách xem sản phẩm, tìm kiếm, đặt hàng, đặt lịch, liên hệ ra sao.
- **Phần B – Trang quản trị** (`/admin`): quản lý sản phẩm, nội dung, khách hàng, lịch hẹn, đơn hàng, email.
- **Phần C – Câu hỏi thường gặp**.

> Ảnh minh hoạ chụp từ bản chạy thử với **dữ liệu mẫu** (tên khách, đơn hàng trong ảnh là giả). Giao diện thật giống hệt, chỉ khác dữ liệu.

## A. Website

### A1. Trang chủ và menu

Trang chủ ghép từ các **khối** (ảnh lớn đầu trang, phong cách, không gian, sản phẩm nổi bật, bài viết, câu chuyện thương hiệu…). Mọi khối sửa được trong admin – xem [B7](#b7-noi-dung-trang-chu-trang-bai-viet).

![Trang chủ](/wiki/w-trang-chu.webp)

Thanh trên cùng hiện **Đang mở cửa / Đã đóng cửa** (tự tính theo giờ Việt Nam từ giờ mở cửa cài trong admin), dòng khuyến mãi, địa chỉ và hotline.

Di chuột vào **Sản phẩm** để mở menu lớn: các nhóm phòng (ảnh + danh mục con), ô *Ghé showroom* và dải **Thương hiệu khác** (Mền gối nhung, Black or White – mở trang ngoài ở tab mới).

![Menu Sản phẩm](/wiki/w-mega-menu.webp)

Trên điện thoại, bấm biểu tượng ☰ để mở menu: ô tìm kiếm, **Mua theo phòng**, Thương hiệu khác, các trang, giờ mở cửa và nút đặt lịch / chỉ đường / gọi.

![Menu điện thoại](/wiki/m-menu.webp)

### A2. Danh sách sản phẩm, bộ lọc, tìm kiếm

Trang **Sản phẩm** (`/san-pham`) và các trang phòng (`/phong-khach`, `/phong-an`…) có **bộ lọc** bên trái:

- **Danh mục**, **khoảng giá** (kéo thanh hoặc nhập số), chất liệu, màu, kích thước.
- **Chỉ hiện sản phẩm còn hàng**.
- **Sắp xếp**: Đề xuất, Mới nhất, Giá tăng / giảm dần, Phổ biến.

Bộ lọc ghi vào đường dẫn (ví dụ `?cat=phong-khach&stock=1`), nên **copy link gửi khách** là khách thấy đúng kết quả đã lọc.

![Danh sách sản phẩm](/wiki/w-san-pham.webp)

Mỗi thẻ sản phẩm có: nhãn tình trạng (*Có sẵn tại showroom*, *Mới về*, *Nhận đặt làm*, hoặc **Hết hàng**), nút ♡ yêu thích, giá (giá gốc gạch ngang nếu đang khuyến mãi; chưa có giá thì hiện **Liên hệ**) và nút **Thêm vào giỏ**.

Ô 🔍 trên header tìm theo **tên, mã sản phẩm (ví dụ C836A), danh mục, chất liệu, màu** – gõ có dấu hay không dấu đều được. Trang kết quả là `/tim-kiem?q=…`, dùng chung bộ lọc.

![Tìm kiếm](/wiki/w-tim-kiem.webp)

Trên điện thoại, bộ lọc gọn trong nút **Bộ lọc** phía trên danh sách.

![Danh sách trên điện thoại](/wiki/m-san-pham.webp)

### A3. Chi tiết sản phẩm

Trang chi tiết có bộ ảnh, giá, chất liệu, thông số, chọn **biến thể** (kích thước / màu / chất liệu), số lượng, **Thêm vào giỏ**, **Mua ngay**, **Đặt lịch xem tại showroom**, **Chat Zalo**, mục *Sản phẩm liên quan* và *Đã xem gần đây*.

![Chi tiết sản phẩm](/wiki/w-chi-tiet.webp)

- Biến thể hết hàng vẫn chọn được để xem, nhưng nút mua tắt và hiện ghi chú *nhận đặt làm*.
- Không mua quá số lượng tồn kho (nếu sản phẩm đang theo dõi tồn kho).

### A4. Giỏ hàng và đặt hàng online

Bấm **Thêm vào giỏ** → giỏ nhỏ mở bên phải để xem nhanh hoặc đi tới thanh toán.

![Giỏ hàng nhỏ](/wiki/w-mini-cart.webp)

Trang **Giỏ hàng** (`/gio-hang`): đổi số lượng, xoá món, xem tổng tiền.

![Giỏ hàng](/wiki/w-gio-hang.webp)

Trang **Thanh toán** (`/thanh-toan`): khách nhập họ tên, **số điện thoại** (di động Việt Nam), email (không bắt buộc), địa chỉ giao hàng, ghi chú; chọn **Thanh toán khi nhận hàng (COD)** hoặc **Chuyển khoản**.

![Thanh toán](/wiki/w-thanh-toan.webp)

Khi khách bấm **Đặt hàng**, hệ thống:

1. **Tính lại giá và tồn kho từ hệ thống** (không tin giá trên trình duyệt). Giá vừa đổi hoặc món vừa hết → báo khách xem lại giỏ, không tạo đơn.
2. **Trừ tồn kho** và tạo **Đơn hàng** (nguồn *Website*, trạng thái *Mới*, thanh toán *Chờ xác nhận*) – cùng lúc, lỗi thì không có gì được ghi.
3. **Tự giao nhân viên phụ trách** (xem [B12](#b12-tu-giao-nhan-vien-phu-trach)) và gửi email (xem [B15](#b15-email-tu-dong)).
4. Khách thấy trang **Đặt hàng thành công** kèm mã đơn (`LF-YYMMDD-XXXX`) và hướng dẫn chuyển khoản (nếu chọn chuyển khoản).

Chống đặt trùng: bấm nút 2 lần chỉ ra **1 đơn**; một số điện thoại đặt tối đa 3 đơn / 10 phút.

### A5. Yêu thích

Bấm ♡ trên thẻ hoặc trang sản phẩm để lưu. Trang **Yêu thích** (`/yeu-thich`, cũng mở được bằng `/wishlist`) hiện các món đã lưu, có nút thêm vào giỏ.

![Yêu thích](/wiki/w-yeu-thich.webp)

- Lưu **trên trình duyệt của khách** (không cần đăng nhập). Đổi máy / xoá dữ liệu trình duyệt thì danh sách mất.
- Sản phẩm **hết hàng vẫn giữ** trong danh sách, có nhãn *Hết hàng*. Sản phẩm bị gỡ / ngừng bán thì tự ẩn.

### A6. Đặt lịch xem showroom

Nút **Đặt lịch** có trên header, nút liên hệ nổi, trang chi tiết sản phẩm, trang Liên hệ. Khách chọn ngày, khung giờ (chỉ hiện giờ còn trong giờ mở cửa), nhập họ tên, số điện thoại / Zalo, món muốn xem.

![Đặt lịch](/wiki/w-dat-lich.webp)

Hệ thống tạo **Khách hàng tiềm năng** + **Lịch hẹn**, tự giao nhân viên và gửi email báo.

### A7. Liên hệ, bản đồ, chỉ đường

Trang **Liên hệ** (`/lien-he`): địa chỉ, giờ mở cửa, điện thoại, email, cách đến showroom, câu hỏi thường gặp và **bản đồ Google** có ghim *Linh's Furniture – 67 Xuân Thủy*.

![Liên hệ](/wiki/w-lien-he.webp)

Mọi nút **Chỉ đường** (trang Liên hệ, chân trang, menu điện thoại, form đặt lịch) mở Google Maps ở chế độ **chỉ đường tới showroom** (điện thoại mở thẳng app Google Maps). Bản đồ và chỉ đường lấy theo **Tên + Địa chỉ** trong admin – đổi địa chỉ là bản đồ đổi theo.

Nút **Liên hệ** nổi góc phải dưới: Zalo, Gọi, Đặt lịch.

### A8. Bản tiếng Anh

Bấm **EN** trên header để sang bản tiếng Anh (`/en`, đường dẫn tiếng Anh như `/en/products`, `/en/living-room`). Nút đổi ngôn ngữ giữ nguyên trang đang xem. Nội dung chưa dịch sẽ hiện tiếng Việt.

![Bản tiếng Anh](/wiki/w-tieng-anh.webp)

### A9. Trang không tồn tại (404)

Đường dẫn sai hiện trang **Không tìm thấy trang** kèm ô tìm sản phẩm, các nút xem theo phòng, *Về trang chủ* và *Liên hệ*.

## B. Trang quản trị

### B1. Đăng nhập, đăng xuất, tài khoản

Vào `/admin`, nhập email và mật khẩu.

![Đăng nhập](/wiki/a-dang-nhap.webp)

- **Quên mật khẩu**: bấm *Quên mật khẩu*, link đặt lại gửi qua email (cần đã bật gửi email thật – [B15](#b15-email-tu-dong)).
- Bấm avatar góc phải: **Tài khoản của tôi** (đổi tên, mật khẩu), **Hướng dẫn sử dụng**, **Xem website**, **Đăng xuất**. Đăng xuất xong quay về **trang chủ website**.
- Mở lại tài liệu này bất cứ lúc nào: mục **Hướng dẫn sử dụng** ở cuối menu trái (hoặc trong menu avatar) – mở ở tab mới.
- Ô **Ngôn ngữ** cạnh avatar đổi ngôn ngữ **nội dung đang sửa** (Tiếng Việt / English). Giao diện admin mặc định tiếng Việt.

![Menu tài khoản](/wiki/a-menu-tai-khoan.webp)

> Tài khoản mẫu của dữ liệu demo **chỉ dùng để thử**. Trên website thật phải xoá hoặc đổi mật khẩu các tài khoản này.

### B2. Phân quyền Admin / Sale

| Chức năng | Admin | Sale |
|---|---|---|
| Sản phẩm, danh mục, bộ sưu tập | Tạo / sửa / xoá | Chỉ xem |
| Giá, đơn giá, phí ship, giảm giá | Sửa được | Không |
| Nội dung web, menu, chân trang, thông tin showroom | Sửa được | Không |
| Thư viện media | Tải lên, sửa, xoá | Tải lên, sửa |
| Import Excel | Có | Không |
| Khách hàng tiềm năng, lịch hẹn, đơn hàng | Thấy **tất cả** | Chỉ thấy việc **được giao cho mình** |
| Giao người phụ trách | Có | Không |
| Mở lại đơn đã huỷ, bỏ xác nhận thanh toán nhập nhầm | Có | Không |
| Xoá lead / lịch hẹn / đơn | Có | Không |
| Email, người dùng, nhật ký thao tác | Có | Chỉ hồ sơ của mình |

Thêm nhân viên (Admin): **Hệ thống › Người dùng › Tạo mới** – họ tên, email, số điện thoại, mật khẩu, **Vai trò** (*Quản trị* / *Nhân viên bán hàng*).

![Người dùng](/wiki/a-nguoi-dung.webp)

### B3. Tổng quan (Dashboard)

Màn hình đầu sau khi đăng nhập:

- **Bộ lọc thời gian** (Hôm nay, 7 ngày, 30 ngày, Tháng này, Tháng trước) và **so sánh với kỳ trước** (mũi tên tăng / giảm).
- Thẻ số liệu: khách mới, lịch hẹn, đơn hàng, doanh thu.
- **Biểu đồ doanh thu** theo ngày / tuần / tháng.
- Khu **Cần bạn xử lý**: lead mới chưa liên hệ, đơn chờ xác nhận thanh toán, lịch hẹn hôm nay…
- Nút **làm mới** và **xuất Excel** số liệu.

![Tổng quan](/wiki/a-tong-quan.webp)

Admin thấy số liệu toàn cửa hàng; Sale chỉ thấy phần được giao cho mình.

### B4. Sản phẩm

**Sản phẩm** hiện dạng quản lý kho: xem **lưới / danh sách**, lọc theo danh mục, tình trạng, tồn kho; chọn nhiều sản phẩm để **sửa hàng loạt** (tình trạng, xuất bản / ẩn…); bấm một sản phẩm để mở **bảng sửa nhanh** bên phải.

![Danh sách sản phẩm trong admin](/wiki/a-san-pham.webp)

Bấm **Chỉnh sửa đầy đủ** (hoặc *Thêm sản phẩm*) để mở form chi tiết:

![Sửa sản phẩm](/wiki/a-san-pham-sua.webp)

| Phần | Nội dung |
|---|---|
| Thanh bên | **Mã sản phẩm** (bắt buộc, không trùng – dùng khi import Excel), đường dẫn (slug), tình trạng, nổi bật trang chủ, thứ tự. |
| Thông tin | Tên, **giá** (trống = *Liên hệ*), **giá khuyến mãi**, **tồn kho**, chất liệu, **Chất liệu (bộ lọc)** và **Nhóm màu (bộ lọc)** – dùng cho bộ lọc trên website, mô tả ngắn, mô tả chi tiết, **thông số** (cặp Tên – Giá trị). |
| Hình ảnh & video | Ảnh đại diện, bộ ảnh, video / link YouTube. |
| Biến thể | Mã biến thể, kích thước, màu, chất liệu, giá riêng, ảnh, **còn hàng**, **tồn kho** riêng. |
| Liên kết | Danh mục, bộ sưu tập, sản phẩm liên quan. |
| SEO | Tiêu đề, mô tả hiển thị trên Google. |

**Tồn kho:** ô *Tồn kho* để **trống = không theo dõi** (luôn bán được). Nhập số thì website trừ khi có đơn, hết thì hiện *Hết hàng*. Sản phẩm có biến thể thì nhập tồn kho ở **từng biến thể**.

Sản phẩm **tự lưu nháp** khi đang gõ – muốn khách thấy phải bấm **Xuất bản** ([B8](#b8-ban-nhap-xem-truoc-phien-ban-thung-rac)).

### B5. Danh mục và bộ sưu tập

**Danh mục**: tên, đường dẫn, mô tả, ảnh, **danh mục cha** (để làm danh mục con, ví dụ *Sofa góc chữ L* thuộc *Phòng khách*), thứ tự, hiện trong menu, SEO.

![Danh mục](/wiki/a-danh-muc.webp)

**Bộ sưu tập**: tên, giới thiệu, ảnh bìa, danh sách sản phẩm, nổi bật, SEO; có bản nháp / xuất bản như sản phẩm.

### B6. Import sản phẩm từ Excel

Dùng khi thêm / cập nhật nhiều sản phẩm một lúc (chỉ Admin).

![Lịch sử import](/wiki/a-import.webp)

1. **Sản phẩm › Import Excel › Tải file mẫu (.xlsx)**. File có 3 sheet: `SanPham` (điền từ dòng 2, cột có `*` là bắt buộc), `HuongDan` (giải thích từng cột), `DanhMuc` (danh mục và bộ sưu tập đang có).
2. Điền dữ liệu: mã, tên, giá, giá khuyến mãi, chất liệu, danh mục / bộ sưu tập (tên hoặc slug **đã có**), tình trạng, thông số (`Tên: Giá trị; …`), **ảnh** (tên file **đã có trong Thư viện media**, ảnh đầu = ảnh đại diện)…
3. **+ Đợt import mới**: chọn file, **chế độ** (tạo mới + cập nhật theo mã / chỉ tạo mới / chỉ cập nhật), **trạng thái** (xuất bản ngay / lưu nháp). Lần đầu nên bật **Chỉ kiểm tra** để xem lỗi trước.
4. Bấm **Lưu** → xem kết quả: số dòng tạo mới, cập nhật, bỏ qua, lỗi và **lỗi từng dòng**. Sửa file rồi import lại.

Quy tắc: khi cập nhật, ô trống = giữ giá trị cũ; tối đa 2000 dòng / đợt; không đổi tên tiêu đề cột.

### B7. Nội dung: trang chủ, trang, bài viết

**Nội dung › Trang chủ**: thêm / xoá / kéo thả các **khối** (Hero, Banner có hẹn giờ hiển thị, Bộ sưu tập, Phong cách, Không gian, Sản phẩm nổi bật theo tab, Bài viết, Câu chuyện thương hiệu, Kêu gọi hành động, Văn bản).

![Trang chủ trong admin](/wiki/a-trang-chu.webp)

Mẹo: trong tiêu đề, bọc chữ bằng `*…*` để in nghiêng (ví dụ `Nội thất gỗ mang *hồn Đông Dương*`).

**Nội dung › Trang**: trang tĩnh (giới thiệu, chính sách đổi trả, bảo hành, giao hàng, thanh toán…). **Nội dung › Cảm hứng**: bài viết blog (tiêu đề, chuyên mục, ảnh bìa, nội dung, sản phẩm liên quan).

> Sau khi **Xuất bản**, website có thể mất **khoảng 1–2 phút** mới hiện nội dung mới (trang được lưu đệm để tải nhanh). Tải lại trang sau 1 phút.

### B8. Bản nháp, xem trước, phiên bản, thùng rác

Áp dụng cho Sản phẩm, Bộ sưu tập, Trang, Bài viết, Trang chủ.

- **Lưu nháp / tự lưu**: bản nháp **không** hiện cho khách.
- **Xuất bản**: đưa lên website. Muốn gỡ xuống: *Bỏ xuất bản*.
- **Xem trước**: mở website ở chế độ nháp (góc dưới có thanh *Đang xem bản nháp · Thoát*). Tab **Xem trực tiếp** hiện website cạnh form.
- **Phiên bản**: lưu tối đa 30 phiên bản – xem, so sánh, khôi phục.
- **Thùng rác**: xoá sẽ vào thùng rác, khôi phục được.

### B9. Thư viện media

**Sản phẩm › Thư viện media**: tải ảnh (hoặc video mp4 / webm), kéo thả nhiều file một lúc. Ảnh tự tạo các cỡ nhỏ (WebP) để web tải nhanh.

![Thư viện media](/wiki/a-media.webp)

- Điền **Mô tả ảnh (alt)** – tốt cho Google và người khiếm thị.
- Ảnh sản phẩm, ảnh danh mục, ảnh menu hiển thị trong **khung vuông 1:1** → nên dùng **ảnh vuông**. Với ảnh không vuông, đặt **điểm lấy nét** (focal point) vào phần chính của sản phẩm để web cắt ảnh quanh điểm đó.
- Thay ảnh: nên **đặt tên file mới** (ảnh trùng tên có thể vẫn hiện bản cũ một thời gian vì được lưu đệm).

### B10. Menu, chân trang, thông tin showroom

**Cấu hình web › Menu điều hướng**:

- **Menu chính**: nhãn + đường dẫn.
- **Menu "Theo phòng"**: mỗi phòng (tên, đường dẫn trang phòng, **Ảnh thẻ** – bấm *Chọn từ thư viện* hoặc tải ảnh mới; để trống = khung trống), mục con.
- **Thương hiệu khác (link ngoài)**: tên, URL, mô tả ngắn, mở tab mới. Xoá hết = ẩn mục này.

![Menu điều hướng](/wiki/a-menu.webp)

**Cấu hình web › Chân trang**: giới thiệu ngắn, các cột liên kết, dòng bản quyền, mạng xã hội.

**Cấu hình web › Thông tin showroom**:

![Thông tin showroom](/wiki/a-thong-tin.webp)

| Tab | Nội dung |
|---|---|
| Doanh nghiệp | Tên thương hiệu, tên công ty, mã số thuế, dòng khuyến mãi đầu trang. |
| Liên hệ | Số điện thoại, email, Zalo, Facebook, Instagram. |
| Địa chỉ | Địa chỉ đầy đủ / ngắn (**bản đồ và nút Chỉ đường lấy theo Tên + Địa chỉ đầy đủ**), link Google Maps (tuỳ chọn). |
| Giờ mở cửa | Giờ mở – đóng từng thứ, ô *Nghỉ*. Dùng cho trạng thái *Đang mở cửa* và khung giờ đặt lịch. |
| Thanh toán | Ngân hàng, số tài khoản, chủ tài khoản, nội dung chuyển khoản (hiện ở trang đặt hàng thành công và email). |

### B11. Khách hàng tiềm năng (Lead)

**Bán hàng › Khách hàng tiềm năng**: lead từ form website hoặc nhân viên tự tạo (khách gọi điện, Zalo, đến trực tiếp…).

![Danh sách lead](/wiki/a-lead.webp)

![Chi tiết lead](/wiki/a-lead-chi-tiet.webp)

- **Loại yêu cầu**: Tư vấn, Báo giá, Đặt làm theo yêu cầu, Đặt lịch xem showroom.
- **Nguồn**: Website, Zalo, Facebook, Điện thoại, Khách đến trực tiếp, Khác.
- **Trạng thái**: Mới → Đã liên hệ → Đã hẹn → Đã đến showroom → Đã chốt (hoặc Đã huỷ). Mỗi lần đổi được ghi vào **Lịch sử trạng thái**.
- **Ghi chú chăm sóc**: mỗi lần liên hệ thêm một dòng (tự ghi người và thời gian). Sale chỉ thêm, không sửa / xoá ghi chú cũ.
- Ô tìm kiếm tìm theo tên, số điện thoại, email; *Bộ lọc* theo trạng thái, người phụ trách.

### B12. Tự giao nhân viên phụ trách

Lead, lịch hẹn, đơn hàng **đến từ website** được tự giao:

1. Cho **người đang phụ trách khách đó** (cùng lead, hoặc cùng số điện thoại ở lead / đơn / lịch hẹn trước).
2. Nếu khách mới: cho **Sale đang ít việc nhất** (lead chưa chốt + đơn chưa xong + lịch hẹn sắp tới); bằng nhau thì người lâu chưa được giao.
3. Chưa có tài khoản Sale: để trống – Admin thấy và giao tay.

Người được giao nhận email *Bạn được giao…*. Bản ghi tạo trong admin: Sale tạo thì tự giao cho chính mình; Admin tự chọn.

### B13. Lịch hẹn

**Bán hàng › Lịch hẹn**: khách, số điện thoại, **thời gian hẹn**, sản phẩm, ghi chú, người phụ trách.

![Lịch hẹn](/wiki/a-lich-hen.webp)

- **Trạng thái**: Đã đặt, Đã xác nhận, Đã đến, Không đến, Đã huỷ.
- Chuyển sang **Đã đến** → lead liên quan tự thành *Đã đến showroom*.
- Chuyển sang **Đã xác nhận** / **Đã huỷ** → khách nhận email (nếu có email).

### B14. Đơn hàng và tồn kho

**Bán hàng › Đơn hàng**: đơn từ website và đơn tạo tay (bán tại showroom).

![Danh sách đơn](/wiki/a-don-hang.webp)

![Chi tiết đơn](/wiki/a-don-hang-chi-tiet.webp)

Tạo đơn tay: chọn lead (nếu có), nhập khách hàng, thêm **dòng hàng** (sản phẩm, mã biến thể, số lượng – đơn giá trống thì lấy giá sản phẩm), phí vận chuyển, giảm giá (Admin), hình thức thanh toán, mã / ảnh chứng từ chuyển khoản. **Mã đơn** và **tổng tiền** tự tính khi lưu.

**Tồn kho tự cập nhật theo đơn:**

| Thao tác | Tồn kho |
|---|---|
| Tạo đơn (website hoặc admin) | Trừ kho |
| Sửa số lượng / đổi sản phẩm | Trừ / hoàn phần chênh lệch |
| **Huỷ đơn** | Hoàn kho |
| Admin mở lại đơn đã huỷ | Trừ lại (kiểm tra còn hàng) |
| Xoá đơn | Hoàn kho |
| Không đủ hàng | Báo *Không đủ tồn kho: … chỉ còn N* và **không lưu** |

**Quy tắc trạng thái:**

- Đơn: Mới → Đang xử lý → Đang giao → **Hoàn thành**; có thể **Đã huỷ** từ các bước trước. Bán tại showroom có thể Mới → Hoàn thành ngay.
- **Hoàn thành** và **Đã huỷ** là trạng thái cuối. Chỉ Admin mở lại đơn đã huỷ (→ Mới) hoặc sửa nhầm Hoàn thành (→ Đang giao).
- Thanh toán: Chờ xác nhận → **Đã xác nhận** (tự ghi người và thời điểm xác nhận) → Đã hoàn tiền. Chỉ hoàn tiền được khi đã xác nhận.

### B15. Email tự động

**Email › Cấu hình email** (Admin): bật / tắt gửi email, tên / email người gửi, email nội bộ nhận thông báo (lọc theo Đơn hàng / Lead / Lịch hẹn), gửi thêm cho Admin / Sale phụ trách, nút **Gửi email thử**; tab *Sự kiện & nội dung* bật / tắt từng loại email, sửa tiêu đề, lời mở đầu (có bản tiếng Anh cho khách chọn English).

![Cấu hình email](/wiki/a-email-cau-hinh.webp)

| Sự kiện | Người nhận |
|---|---|
| Đơn hàng mới | Nhân viên + khách |
| Đổi trạng thái đơn (mặc định: Đang giao, Hoàn thành, Đã huỷ) | Khách |
| Xác nhận thanh toán | Khách |
| Lead mới từ website | Nhân viên + khách (nếu có email) |
| Lịch hẹn mới; xác nhận / huỷ lịch hẹn | Nhân viên + khách |
| Được giao phụ trách | Sale được giao |

**Email › Lịch sử email**: mỗi email một dòng – người nhận, tiêu đề, trạng thái (Đang chờ gửi, Đã gửi, Đã đến hộp thư, Đã mở, Bị trả về, Gửi lỗi, Bỏ qua…), số lần mở, lỗi, và xem lại nội dung.

![Lịch sử email](/wiki/a-email-lich-su.webp)

> Khi chưa cài khoá gửi mail (chế độ **thử**), hệ thống **không gửi thật** nhưng vẫn lưu email vào Lịch sử email để xem nội dung. Email lỗi tự gửi lại tối đa 3 lần.

### B16. Nhật ký thao tác

**Hệ thống › Nhật ký thao tác** (Admin): mọi thao tác tạo / sửa / xoá trên sản phẩm, nội dung, lead, lịch hẹn, đơn hàng, người dùng, cấu hình đều được ghi – thời gian, người làm, đối tượng, chi tiết thay đổi. Không ai sửa / xoá được nhật ký.

![Nhật ký thao tác](/wiki/a-nhat-ky.webp)

## C. Câu hỏi thường gặp

**Sửa nội dung rồi mà website chưa đổi?**
Kiểm tra đã bấm **Xuất bản** chưa (bản tự lưu chỉ là nháp). Đã xuất bản thì chờ 1–2 phút rồi tải lại trang.

**Sale không thấy lead / đơn hàng?**
Sale chỉ thấy việc được giao. Admin mở bản ghi, chọn **Người phụ trách**.

**Không lưu được đơn, báo "Không đủ tồn kho"?**
Sản phẩm / biến thể đang theo dõi tồn kho và không đủ số lượng. Nhập thêm tồn kho ở sản phẩm, hoặc để trống ô tồn kho nếu không muốn theo dõi.

**Không đổi được trạng thái đơn?**
Đơn *Hoàn thành* / *Đã huỷ* đã kết thúc – nhờ Admin mở lại. *Đã hoàn tiền* chỉ chọn được sau khi *Đã xác nhận* thanh toán.

**Ảnh sản phẩm bị cắt mất phần quan trọng?**
Khung ảnh là hình vuông. Dùng ảnh vuông, hoặc mở ảnh trong Thư viện media và kéo **điểm lấy nét** vào sản phẩm.

**Import Excel báo lỗi danh mục / ảnh không tồn tại?**
Tạo danh mục hoặc tải ảnh lên Thư viện media trước; xem tên đúng trong sheet `DanhMuc` của file mẫu mới nhất.

**Khách không nhận được email?**
Mở **Email › Lịch sử email**, xem trạng thái dòng email đó (*Gửi lỗi* / *Bị trả về* có ghi lý do; *Bỏ qua* thường do sự kiện đang tắt). Thử **Gửi email thử**.

**Lỡ xoá hoặc sửa sai?**
Vào **Thùng rác** để khôi phục, hoặc tab **Phiên bản** để quay lại bản cũ.
