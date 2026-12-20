import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { richDoc } from '../payload/seed/lexical'

// Bug sheet (dòng 64, 67, 68 – 18/12/2026):
//   64 – Cài đặt doanh nghiệp → Liên hệ: thêm "Email phụ" (cột email_alt), điền linhnguyen@hbdecor.com.vn nếu đang trống.
//   67 – Trang "Chính sách bảo hành": nội dung mới do khách gửi (bảo hành 12 tháng).
//   65 – Chân trang: dòng bản quyền "© 2016–{year}".
//   68 – Trang "Chính sách thanh toán": thêm thanh toán bằng thẻ, không nhận American Express.
// Nội dung chính sách chỉ thay khi admin CHƯA sửa (khối văn bản vẫn còn câu của bản mẫu cũ); đã sửa thì bỏ qua + ghi log.
// Thay bằng payload.update → tạo phiên bản mới, admin xem / khôi phục bản cũ ở tab "Phiên bản" của trang.

const EMAIL_ALT = 'linhnguyen@hbdecor.com.vn'

export const WARRANTY = {
  marker: 'Kết cấu gỗ (mối mọt',
  seoDescription: "Bảo hành 12 tháng cho sản phẩm đồ gỗ Linh's Furniture: thời gian, điều kiện và các trường hợp không thuộc phạm vi bảo hành.",
  content: [
    '## 1. Thời gian bảo hành',
    '- Sản phẩm đồ gỗ được bảo hành 12 tháng kể từ ngày giao hàng.',
    '- Chính sách bảo hành chỉ áp dụng đối với các lỗi kỹ thuật từ nhà sản xuất như kết cấu, liên kết hoặc các lỗi phát sinh từ quá trình sản xuất.',
    '## 2. Điều kiện bảo hành',
    '- Khách hàng cần cung cấp hóa đơn mua hàng hoặc chứng từ mua hàng hợp lệ để được áp dụng bảo hành.',
    '- Chính sách bảo hành chỉ áp dụng cho khách hàng mua trực tiếp tại cửa hàng hoặc qua các kênh bán hàng chính thức của công ty.',
    '- Sản phẩm được chuyển nhượng, mua lại, tặng cho hoặc giao dịch qua bên thứ ba sẽ không thuộc phạm vi bảo hành.',
    '## 3. Các trường hợp không thuộc phạm vi bảo hành',
    '- Hư hỏng do sử dụng, bảo quản không đúng cách.',
    '- Trầy xước, va đập, rơi vỡ hoặc hư hỏng do tác động bên ngoài.',
    '- Hao mòn tự nhiên trong quá trình sử dụng.',
    '- Sản phẩm bị tự ý sửa chữa, thay đổi kết cấu hoặc sử dụng sai công năng.',
    '- Các sản phẩm trang trí bị vỡ hoặc hư hỏng do tác động cơ học.',
  ],
}

export const PAYMENT = {
  marker: 'chuyển khoản ngân hàng hoặc tiền mặt',
  seoDescription: 'Hình thức thanh toán: chuyển khoản, thẻ (không nhận American Express), tiền mặt; đặt cọc cho sản phẩm đặt làm.',
  content: [
    "Linh's Furniture nhận thanh toán bằng chuyển khoản ngân hàng, thẻ hoặc tiền mặt tại showroom / khi giao hàng.",
    '## Hình thức thanh toán',
    '- Chuyển khoản ngân hàng.',
    '- Thẻ. Lưu ý: không nhận thẻ American Express (Amex).',
    '- Tiền mặt.',
    '## Sản phẩm có sẵn',
    'Thanh toán 100% khi nhận hàng, hoặc chuyển khoản trước để giữ hàng. Showroom giữ hàng tối đa 7 ngày sau khi nhận cọc.',
    '## Sản phẩm đặt làm',
    '- Đặt cọc 50% giá trị đơn hàng khi ký xác nhận bản vẽ.',
    '- Thanh toán 50% còn lại khi giao hàng và lắp đặt hoàn tất.',
    '## Chuyển khoản',
    'Nội dung chuyển khoản ghi mã đơn hàng (dạng LF-YYMMDD-XXXX) và số điện thoại. Nhân viên sẽ xác nhận đã nhận tiền qua Zalo hoặc email trong giờ làm việc.',
    'Xuất hóa đơn VAT theo yêu cầu – vui lòng cung cấp thông tin công ty khi đặt hàng.',
  ],
}

type Policy = typeof WARRANTY

async function updatePolicy({ payload, req }: Pick<MigrateUpArgs, 'payload' | 'req'>, policyType: string, policy: Policy) {
  const { docs } = await payload.find({
    collection: 'pages',
    where: { policyType: { equals: policyType } },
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
      payload.logger.info(`[sheet 63–68] Bỏ qua trang "${page.slug}" (${policyType}): nội dung đã được sửa trong admin.`)
      continue
    }
    const nextLayout = layout.map((b, i) => (i === idx ? { ...b, content: richDoc(policy.content) } : b))
    await payload.update({
      collection: 'pages',
      id: page.id,
      locale: 'vi',
      depth: 0,
      data: {
        layout: nextLayout,
        seo: { ...((page as any).seo ?? {}), description: policy.seoDescription },
        _status: 'published',
      } as any,
      req,
    })
    payload.logger.info(`[sheet 63–68] Đã cập nhật trang "${page.slug}" (${policyType}).`)
  }
}

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN IF NOT EXISTS "email_alt" varchar;`)
  await db.execute(sql`UPDATE "site_settings" SET "email_alt" = ${EMAIL_ALT} WHERE "email_alt" IS NULL OR "email_alt" = '';`)

  // 65 – Dòng bản quyền footer theo spec "© 2016–2026" (bỏ khoảng trắng quanh gạch nối), chỉ đổi đúng cụm này.
  await db.execute(sql`UPDATE "footer_locales" SET "copyright" = replace("copyright", '© 2016 – {year}', '© 2016–{year}') WHERE "copyright" LIKE '%© 2016 – {year}%';`)

  await updatePolicy({ payload, req }, 'warranty', WARRANTY)
  await updatePolicy({ payload, req }, 'payment', PAYMENT)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  // Nội dung chính sách không tự hoàn tác: khôi phục bản cũ ở tab "Phiên bản" của từng trang trong admin.
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "email_alt";`)
}
