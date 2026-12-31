import { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-postgres'
import { richDoc } from '../payload/seed/lexical'

// Nội dung mới do khách gửi (31/12/2026) cho ba trang chính sách: thanh toán, giao nhận – vận chuyển và bảo hành.
// Chỉ thay khi admin CHƯA sửa (khối văn bản vẫn còn câu "marker" của bản cũ); đã sửa thì bỏ qua + ghi log.
// Thay bằng payload.update → tạo phiên bản mới, admin xem / khôi phục bản cũ ở tab "Phiên bản" của trang.
// (Không kèm file .json snapshot: migration chỉ đổi dữ liệu.)
const PAYMENT = {
  policyType: 'payment',
  marker: 'thẻ hoặc tiền mặt tại showroom / khi giao hàng',
  title: 'Chính sách và hình thức thanh toán',
  seoTitle: "Chính sách và hình thức thanh toán | Linh's Furniture",
  seoDescription: "Chính sách thanh toán tại Linh's Furniture: báo giá hiệu lực 07 ngày, đặt cọc 50%, giữ hàng 30 ngày; tiền mặt, thẻ Visa/Mastercard, chuyển khoản.",
  content: [
    '## Báo giá',
    "Linh's Furniture sẽ báo giá theo yêu cầu của khách hàng. Báo giá có hiệu lực trong vòng 07 ngày hoặc khi sản phẩm hết hàng.",
    '## Điều khoản về đơn đặt hàng',
    'Khi quý khách xác nhận mua hàng sau khi báo giá bằng tin nhắn, email chúng tôi sẽ làm đơn đặt hàng và quý khách sẽ tiến hành đặt cọc 50% giá trị đơn hàng.',
    "Linh's Furniture sẽ giữ hàng trong vòng 30 ngày tính từ thời điểm quý khách đặt cọc. Nếu sau 30 ngày quý khách không liên lạc để thanh toán đủ số tiền còn lại của đơn hàng, chúng tôi có quyền bán sản phẩm này mà không cần thông báo và không hoàn tiền lại. Chúng tôi sẽ chủ động liên hệ và nhắc nhở quý khách trước khi đến hạn.",
    '## Hình thức thanh toán',
    '- Tiền mặt',
    '- Thẻ Visa/ Mastercard/ Chuyển khoản',
  ],
}

const SHIPPING = {
  policyType: 'shipping',
  marker: 'Đội giao hàng của showroom trực tiếp vận chuyển',
  title: 'Chính sách giao nhận và vận chuyển',
  seoTitle: "Chính sách giao nhận và vận chuyển | Linh's Furniture",
  seoDescription: "Chính sách giao nhận và vận chuyển của Linh's Furniture: phương thức, phí và thời gian giao hàng trong và ngoài TP.HCM.",
  content: [
    '## a. Phương thức giao hàng',
    '- Giao nhận trong nội bộ TP. Hồ Chí Minh.',
    '- Khách hàng chịu phí vận chuyển khi giao nhận ngoài địa phận TP.HCM.',
    '## b. Thời gian giao hàng',
    'Phụ thuộc vào vị trí nhận hàng và vị trí kho lưu trữ hàng hóa của công ty.',
    '## c. Trường hợp phát sinh chậm trễ',
    'Trường hợp phát sinh chậm trễ trong việc giao hàng, công ty sẽ liên hệ kịp thời cho khách hàng và đưa ra phương thức giải quyết hài lòng nhất cho khách hàng.',
  ],
}

const WARRANTY = {
  policyType: 'warranty',
  marker: 'Hư hỏng do sử dụng, bảo quản không đúng cách.',
  title: 'Chính sách bảo hành',
  seoTitle: "Chính sách bảo hành | Linh's Furniture",
  seoDescription: "Bảo hành 12 tháng cho sản phẩm đồ gỗ Linh's Furniture: thời gian, điều kiện, các trường hợp không thuộc phạm vi và quy trình bảo hành.",
  content: [
    '## 1. Thời gian bảo hành',
    '- Sản phẩm đồ gỗ được bảo hành 12 tháng kể từ ngày giao hàng.',
    '- Chính sách bảo hành chỉ áp dụng đối với các lỗi kỹ thuật từ nhà sản xuất như kết cấu, liên kết hoặc các lỗi phát sinh từ quá trình sản xuất.',
    '## 2. Điều kiện bảo hành',
    '- Khách hàng cần cung cấp hóa đơn mua hàng hoặc chứng từ mua hàng hợp lệ để được áp dụng bảo hành.',
    '- Chính sách bảo hành chỉ áp dụng cho khách hàng mua trực tiếp tại cửa hàng hoặc qua các kênh bán hàng chính thức của công ty.',
    '- Sản phẩm được chuyển nhượng, mua lại, tặng cho hoặc giao dịch qua bên thứ ba sẽ không thuộc phạm vi bảo hành.',
    '## 3. Các trường hợp không thuộc phạm vi bảo hành',
    '- Hư hỏng do sử dụng, bảo quản hoặc vệ sinh không đúng cách.',
    '- Trầy xước, va đập, rơi vỡ hoặc hư hỏng do tác động bên ngoài.',
    '- Hao mòn tự nhiên trong quá trình sử dụng.',
    '- Sản phẩm bị tự ý sửa chữa, thay đổi kết cấu hoặc sử dụng sai công năng.',
    '- Các sản phẩm trang trí dễ vỡ hoặc hư hỏng do tác động cơ học.',
    '## 4. Đặc tính tự nhiên của sản phẩm gỗ',
    '- Sản phẩm được chế tác thủ công từ gỗ tự nhiên, vì vậy màu sắc, vân gỗ, mắt gỗ và sắc độ hoàn thiện có thể có sự khác biệt giữa các sản phẩm.',
    '- Những khác biệt này là đặc tính tự nhiên của vật liệu và quy trình thủ công, không ảnh hưởng đến chất lượng sản phẩm và không được xem là lỗi hoặc khuyết điểm để bảo hành, đổi trả.',
    '## 5. Giới hạn áp dụng bảo hành',
    '- Bảo hành chỉ áp dụng đối với sản phẩm được sử dụng trong điều kiện dân dụng thông thường.',
    '- Chính sách bảo hành không áp dụng cho sản phẩm được sử dụng trong môi trường thương mại, dịch vụ, trưng bày công cộng hoặc các khu vực có tần suất sử dụng cao vượt quá mục đích dân dụng thông thường.',
    '## 6. Quy trình bảo hành',
    '- Đối với các địa điểm trong nội thành TP. Hồ Chí Minh, Công ty Linh sẽ cử nhân viên đến kiểm tra tình trạng sản phẩm.',
    '- Tùy theo mức độ và tình trạng thực tế của sản phẩm, việc bảo hành sẽ được thực hiện tại chỗ hoặc sản phẩm sẽ được đưa về nhà máy để sửa chữa, xử lý.',
    '- Thời gian xử lý bảo hành sẽ được thông báo cụ thể sau khi hoàn tất kiểm tra.',
    'Trân trọng cám ơn.',
  ],
}

async function updatePolicy({ payload, req }: Pick<MigrateUpArgs, 'payload' | 'req'>, policy: typeof PAYMENT) {
  const { docs } = await payload.find({
    collection: 'pages',
    where: { policyType: { equals: policy.policyType } },
    locale: 'vi',
    fallbackLocale: false,
    depth: 0,
    limit: 10,
    draft: false,
    req,
  })
  for (const page of docs) {
    const layout = (page.layout ?? []) as any[]
    const idx = layout.findIndex((b) => b?.blockType === 'richText' && JSON.stringify(b.content ?? '').includes(policy.marker))
    if (idx < 0) {
      payload.logger.info(`[policies] Bỏ qua trang "${page.slug}": nội dung đã được sửa trong admin.`)
      continue
    }
    await payload.update({
      collection: 'pages',
      id: page.id,
      locale: 'vi',
      depth: 0,
      data: {
        title: policy.title,
        layout: layout.map((b, i) => (i === idx ? { ...b, content: richDoc(policy.content) } : b)),
        seo: { ...((page as any).seo ?? {}), title: policy.seoTitle, description: policy.seoDescription },
        _status: 'published',
      } as any,
      req,
    })
    payload.logger.info(`[policies] Đã cập nhật trang "${page.slug}".`)
  }
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const policy of [PAYMENT, SHIPPING, WARRANTY]) await updatePolicy({ payload, req }, policy)
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  payload.logger.warn('20261231_100000_policy_pages: down() is a no-op – khôi phục ở tab "Phiên bản" trong admin.')
}
