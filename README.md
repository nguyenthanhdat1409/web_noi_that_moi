# Website mới Linh's Furniture – Trang chủ hướng C

Mã nguồn trang chủ theo brief (8 section): Hero · Bộ sưu tập nổi bật · Khám phá theo phong cách · Mua theo không gian · Sản phẩm nổi bật · Cảm hứng · Câu chuyện thương hiệu · Footer. Kèm header (mega menu, menu điện thoại dạng ngăn kéo), nút liên hệ nổi (Zalo · Gọi · Đặt lịch), popup đặt lịch xem showroom, trạng thái mở cửa tự tính theo giờ Việt Nam, SEO (metadata, JSON-LD FurnitureStore, sitemap, robots).

Công nghệ: Next.js 15 (App Router) + React 19 + TypeScript + CSS thuần, Payload CMS 3 (admin tại `/admin`) + PostgreSQL, font Playfair Display & Be Vietnam Pro (có đủ dấu tiếng Việt).

**Hướng dẫn sử dụng website & trang quản trị (cho người vận hành):** [docs/HUONG_DAN_SU_DUNG.md](docs/HUONG_DAN_SU_DUNG.md)

## Chạy trên máy Windows

1. Cài **Node.js 20 LTS** tại https://nodejs.org (chọn bản LTS, bấm Next đến hết).
2. Giải nén file zip vào `C:\Web_Noi_That_Moi` (để thư mục `src`, `public`, `package.json` nằm ngay trong đó).
3. Mở **Command Prompt** hoặc **PowerShell**, chạy:

```
cd C:\Web_Noi_That_Moi
npm install
npm run dev
```

4. Mở trình duyệt vào http://localhost:3000

Bản chạy thật (nhanh hơn): `npm run build` rồi `npm start`.

## Chạy local kèm CMS (Payload + Postgres)

Yêu cầu: Node.js 20+ (khuyên dùng 22), Docker Desktop (hoặc Postgres 16 cài sẵn).

```bash
cp .env.example .env          # rồi sửa PAYLOAD_SECRET
npm install
npm run db:up                 # bật Postgres trong Docker (cổng 5432)
npm run seed                  # (tuỳ chọn) nạp dữ liệu mẫu từ src/data + tạo tài khoản admin/sale
npm run dev
```

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin (nếu không seed, lần đầu vào sẽ được tạo tài khoản admin đầu tiên)
- Tài khoản seed: `admin@linhfurniture.local` / `admin123` và `sale@linhfurniture.local` / `sale123` (chỉ dùng cho dev)
- Ở dev, Payload tự tạo/cập nhật bảng (`PAYLOAD_DB_PUSH=true`). Ảnh upload lưu ở thư mục `./media`.
- Sau khi sửa schema trong `src/payload/**`: `npm run generate:types` (sinh `src/payload-types.ts`) và `npm run generate:importmap` nếu thêm component admin.
- Dừng DB: `npm run db:down` (dữ liệu vẫn giữ trong volume `pgdata`).

- Test giao diện (Playwright, đo style/vị trí đã tính): `npm run test:ui`. Cần dev server đang chạy ở http://localhost:3000 (đổi bằng `UI_BASE_URL`) và Playwright có sẵn trên máy: `npx playwright install chromium` hoặc cài global. Playwright không nằm trong `package.json`.

Không có Docker: tạo database `noithat` trong Postgres của máy và sửa `DATABASE_URL` trong `.env`.

## Chạy toàn bộ bằng Docker (web + database)

```bash
cp .env.example .env                              # điền PAYLOAD_SECRET
docker compose up -d --build                      # build image và chạy → http://localhost:3000
docker compose --profile tools run --rm seed      # lần đầu (DB trống): tạo bảng + dữ liệu demo
```

- `app`: bản production (Next standalone), ảnh upload lưu ở `./media` (mount vào container).
- `db`: Postgres 17, dữ liệu ở volume `noithat_pgdata` (dùng chung với container `noithat-db` cũ nếu có).
- Build lại sau khi sửa code: `docker compose up -d --build app`. Xem log: `docker compose logs -f app`.
- Bản production không tự tạo bảng: sau khi đổi schema hãy chạy lại lệnh `seed` ở trên (nó chạy Payload ở chế độ development để đồng bộ bảng) hoặc dùng migration.
- Đổi image Node nếu máy không tải được `node:22-alpine`: `docker compose build --build-arg NODE_IMAGE=node:22-slim`.

### Cấu trúc CMS

```
src/payload.config.ts            Cấu hình Payload: DB, ngôn ngữ VI/EN, S3/R2, collections, globals
src/payload/collections/         Sản phẩm, Danh mục, Bộ sưu tập, Media, Trang, Bài viết,
                                 Lead, Lịch hẹn, Đơn hàng, Người dùng, Nhật ký thao tác
src/payload/globals/             Thông tin showroom, Trang chủ (khối), Menu, Footer
src/payload/blocks/              Các khối dựng trang chủ / trang
src/payload/access/              Phân quyền Admin / Sale
src/payload/hooks/auditLog.ts    Ghi nhật ký mọi thay đổi
src/payload/seed/                Script nạp dữ liệu mẫu
src/payload/import/              Import sản phẩm từ Excel (file mẫu, đọc file, tạo/cập nhật)
src/payload/email/               Gửi email: sự kiện, hook, hàng đợi (Jobs), Resend, webhook
src/emails/                      Template React Email
src/app/(frontend)/              Website (giao diện cũ, giữ nguyên)
src/app/(payload)/               Admin + REST/GraphQL API của Payload (/admin, /api/...)
src/app/(frontend)/api/booking   Form đặt lịch → tạo Lead + Lịch hẹn trong CMS
src/app/(frontend)/api/preview   Xem trước bản nháp từ admin (draft mode)
src/app/(frontend)/api/webhooks/resend  Webhook Resend → cập nhật trạng thái email
```

### Nhập và xuất sản phẩm bằng Excel

Mở **Admin → Sản phẩm → Lịch sử import**. Chỉ quản trị viên được xem file, tải dữ liệu, xác nhận hoặc hoàn tác.

1. Chọn **Xuất** để lọc theo danh mục, mã hoặc tên. Có thể lấy bảng giá, danh sách ảnh hoặc tất cả các cột hỗ trợ nhập. Mỗi trang tối đa 2.000 dòng. Xem số trang trong tên file và sheet `HuongDan`.
2. Tạo đợt mới và chọn thêm mới, cập nhật, chỉ cập nhật giá, chỉ cập nhật ảnh hoặc tạo mới kèm cập nhật. Muốn thay giá thì dùng bảng giá và chọn **Chỉ cập nhật giá**. Hai chế độ giá và ảnh chỉ tác động mã có sẵn. Không sửa mã khi cập nhật. Định dạng cột mã là văn bản để giữ số 0 đầu.
3. Chọn file `.xlsx`. Kiểm tra các cột tự ghép, sửa thủ công nếu cần. Mẫu ghép cột lưu theo trình duyệt. Ô trống giữ giá trị hiện tại. Danh mục và bộ sưu tập cần có sẵn. Chế độ đồng bộ không xóa sản phẩm vắng mặt trong file.
4. Với ảnh, dùng tên tệp đã có trong thư viện hoặc chọn thêm ZIP. Ví dụ `SP001.jpg` làm ảnh đại diện, `SP001_1.jpg` và `SP001_2.jpg` làm ảnh bổ sung. Có thể chọn riêng ZIP trong chế độ ảnh. ZIP được mở trên trình duyệt. Ảnh được tải từng tệp sau khi đồng ý và vẫn nằm trong thư viện nếu không xác nhận nhập hoặc nếu hoàn tác. Nên nén mỗi ảnh xuống dưới 4 MB khi dùng Vercel.
5. Xem thay đổi từng dòng, bỏ chọn các dòng chưa muốn ghi. Tải Excel lỗi để sửa và gửi lại trong đợt riêng. Mặc định lưu nháp. Chọn xuất bản sẽ công khai cả nội dung nháp đang có. Chỉ xác nhận sau khi đã đối chiếu.
6. Mở lại đợt nhập để xem tiến độ và kết quả. Hoàn tác đưa sản phẩm mới vào thùng rác, khôi phục các trường đã sửa nếu an toàn và báo riêng các xung đột. Kiểm tra danh sách xung đột trước khi sửa tiếp.

#### Vận hành

- Chạy migration `20261226_143000_product_import_jobs` trước khi dùng hàng đợi trên môi trường có sẵn. Cấu hình lưu trữ riêng cho bảng tính. Không cho truy cập công khai thư mục imports.
- Payload Jobs ghi mỗi lô tối đa 10 dòng trong một giao dịch PostgreSQL. Lô kế tiếp được lưu cùng giao dịch. Dữ liệu đã đổi kể từ lúc kiểm tra hoặc lỗi khi ghi có thể khiến cả lô không được ghi. Các lô đã hoàn thành vẫn được giữ.
- Sau khi xác nhận, Next.js chạy nền trong từng khoảng tối đa khoảng 40 giây. Mở trang kết quả để tiếp tục nếu tác vụ bị gián đoạn. Khi đóng trang, phần còn lại phụ thuộc vào autoRun hoặc lịch chạy hàng đợi mặc định. Lịch Vercel trong dự án chạy hằng ngày, cần cấu hình CRON_SECRET. Với lô lớn nên có tiến trình chạy hàng đợi thường xuyên hơn.
- Kiểm thử PostgreSQL trong `src/payload/import/queue.int.test.ts` chỉ chạy khi `LF_DISPOSABLE_DB=true` và DATABASE_URL trỏ tới socket riêng dưới `/tmp/lf-import-pg.*`. Dùng DB trống, bật đồng bộ schema cho DB tạm và tắt JOBS_AUTORUN.

### Email (Resend + React Email)

- **Gửi tự động** (hook `afterChange`, chạy nền qua Payload Jobs – không làm chậm thao tác lưu, lỗi tự thử lại tối đa 3 lần):
  - Đơn hàng mới → báo Admin/Sale + xác nhận cho khách (kèm bảng sản phẩm, thông tin chuyển khoản)
  - Đổi trạng thái đơn (mặc định: Đang giao / Hoàn thành / Đã huỷ) và xác nhận thanh toán → báo khách
  - Lead mới từ form website → báo nội bộ + cảm ơn khách (nếu khách nhập email)
  - Lịch hẹn mới → báo nội bộ + khách; xác nhận / huỷ lịch hẹn → báo khách
  - Đổi người phụ trách (lead / lịch hẹn / đơn) → báo Sale được giao
- **Admin → Email → Cấu hình email**: tên/email người gửi, Reply-To, danh sách email nội bộ (lọc theo loại), gửi thêm cho mọi Admin / Sale phụ trách, bật/tắt từng sự kiện, sửa tiêu đề + lời mở đầu (VI/EN, có biến `{orderNumber}`, `{name}`…), nút **Gửi email thử**, link xem mẫu giao diện.
- **Admin → Email → Lịch sử email**: mỗi email 1 dòng – gửi cho ai, sự kiện, bản ghi liên quan, trạng thái (Đã gửi → Đã đến → Đã mở → Đã bấm link, hoặc Bounce / Báo spam / Lỗi), số lần mở, diễn biến từng webhook và **xem lại nội dung** email.
- Ngôn ngữ email cho khách: field *Ngôn ngữ email cho khách* (vi/en) trên Lead / Lịch hẹn / Đơn; form website gửi `locale: "en"` để chọn tiếng Anh. Email nội bộ luôn tiếng Việt.
- Template ở `src/emails/*.tsx` (React Email). Xem mẫu với dữ liệu demo: `/api/email-logs/preview?template=OrderConfirmation` (đăng nhập admin).

**Dev local không cần key**: để trống `RESEND_API_KEY` → chế độ *mock*: không gửi thật, email vẫn vào Lịch sử email (xem được nội dung), console in `[email:mock] ...`. Seed không gửi email.

Thử webhook ở local (khi chưa đặt `RESEND_WEBHOOK_SECRET`, chỉ dev mới nhận request không chữ ký):

```bash
curl -X POST http://localhost:3000/api/webhooks/resend -H 'svix-id: test-1' \
  -d '{"type":"email.opened","data":{"email_id":"<Mã email trong Lịch sử email>"}}'
```

**Gửi thật**:
1. Tạo API key trên Resend → `RESEND_API_KEY`. Xác minh domain (vd. `linhfurniture.vn`) → `EMAIL_FROM="Linh's Furniture <no-reply@linhfurniture.vn>"` (chưa có domain thì `onboarding@resend.dev` chỉ gửi được tới email chủ tài khoản Resend).
2. Bật *Open tracking* / *Click tracking* cho domain trên Resend (để có trạng thái Đã mở / Đã bấm link).
3. Resend → Webhooks → thêm endpoint `https://<domain>/api/webhooks/resend`, chọn các sự kiện `email.*` → copy *Signing secret* vào `RESEND_WEBHOOK_SECRET` (chữ ký được kiểm tra bằng svix; production thiếu secret sẽ từ chối webhook).
4. Vercel: `vercel.json` có cron mỗi phút gọi `/api/payload-jobs/run` để gửi lại email lỗi – đặt `CRON_SECRET`. Máy chủ chạy liên tục (dev, Docker) thì Payload tự chạy hàng đợi mỗi phút (`JOBS_AUTORUN=false` để tắt).
5. Khi có `RESEND_API_KEY`, email hệ thống của Payload (quên mật khẩu admin) cũng gửi qua Resend.

### Phân quyền

- **Admin**: toàn quyền, cấu hình web, giá, phân công lead/đơn cho Sale.
- **Sale**: chỉ xem/cập nhật lead, lịch hẹn, đơn hàng được giao cho mình; không sửa giá, không sửa nội dung/cấu hình web, không xoá.

### Database production (Neon Postgres) và migration

Production dùng Neon Postgres (region `ap-southeast-1`, chuỗi **pooled**). Schema được quản lý bằng migration trong `src/migrations/`, không dùng `push`.

- `.env` (không commit): `DATABASE_URL=<chuỗi pooled của Neon>`, `PAYLOAD_DB_PUSH=false`.
- Chạy migration: `npm run migrate`; xem trạng thái: `npm run migrate:status`.
- Sau khi sửa schema trong `src/payload/**`: `npm run migrate:create <ten-thay-doi>` (chạy với DB đã ở migration mới nhất), commit file sinh ra trong `src/migrations/`, rồi `npm run migrate` trên production.
- DB dev đang dùng `push` thì không cần migrate. Nếu muốn chạy migration lên một DB dev đã được push trước đó, Payload sẽ hỏi xác nhận; nên dùng DB trống.
- Vercel: đặt `DATABASE_URL`, `PAYLOAD_SECRET`, `NEXT_PUBLIC_SERVER_URL`, `PAYLOAD_DB_PUSH=false` trong Environment Variables, và Build Command = `npm run ci` (chạy migration rồi mới build).
- Ảnh: điền các biến `S3_*` (Cloudflare R2) để ảnh tự lưu lên R2.

## Cấu trúc thư mục

```
public/images/          Ảnh (WebP) – thay bằng ảnh chụp mới, giữ nguyên tên file hoặc sửa trong src/data
src/app/(frontend)/layout.tsx      Khung chung: font, SEO, JSON-LD, header, footer, nút liên hệ, popup đặt lịch
src/app/(frontend)/page.tsx        Trang chủ – ghép các section
src/app/(frontend)/globals.css     Toàn bộ giao diện (màu, chữ, bố cục, responsive)
src/app/(frontend)/api/booking     API nhận lịch hẹn → tạo Lead + Lịch hẹn trong CMS
src/app/sitemap.ts      Sitemap tự sinh
src/app/robots.ts       robots.txt
src/components/         Header, Footer, các section, popup đặt lịch, nút liên hệ nổi
src/data/site.ts        Thông tin doanh nghiệp, giờ mở cửa, menu, mega menu
src/data/home.ts        Nội dung trang chủ: bộ sưu tập, phong cách, không gian, sản phẩm, bài viết
src/lib/hours.ts        Tính trạng thái mở cửa theo múi giờ Asia/Ho_Chi_Minh
```

## Sửa nội dung nhanh

- Hotline, địa chỉ, MST, giờ mở cửa, link Zalo/Facebook: `src/data/site.ts`
- Sản phẩm nổi bật, bộ sưu tập, ảnh từng ô: `src/data/home.ts`
- Màu thương hiệu: đầu file `src/app/globals.css` (biến `--jade`, `--terra`…)

## Còn để giữ chỗ

- `[GIÁ]`, ưu đãi trên thanh đầu trang, đánh giá Google, logo Bộ Công Thương.
- Ảnh đang lấy tạm từ web cũ; nhiều ô cần ảnh phối cảnh mới theo danh sách chụp.
- Các link danh mục, sản phẩm, bài viết trỏ tới đường dẫn của các trang sẽ làm tiếp (hiện ra trang 404 thân thiện).

## Bước tiếp theo (theo bảng module)

1. Gắn Payload CMS: chuyển `src/data/*` thành collection/global trong admin (sản phẩm, danh mục, trang chủ theo khối, cài đặt doanh nghiệp, lịch hẹn).
2. Trang danh mục, chi tiết sản phẩm, đặt làm, showroom, cảm hứng, giới thiệu, liên hệ, chính sách.
3. Song ngữ /vi/ – /en/ với hreflang.
4. Nối API đặt lịch vào CMS + thông báo Zalo/email cho nhân viên; Google Analytics 4 (sự kiện Zalo, gọi, đặt lịch).
