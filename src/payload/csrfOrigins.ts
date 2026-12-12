// Danh sách origin được tin khi admin gửi lệnh ghi (POST / PATCH / DELETE) bằng cookie đăng nhập.
//
// Payload chỉ nhận cookie đăng nhập nếu header Origin nằm trong `csrf`. Mặc định `csrf` = [serverURL];
// production đang đặt NEXT_PUBLIC_SERVER_URL = http://localhost:3000 nên mọi lệnh ghi từ
// https://linhfurniture.vercel.app bị coi là chưa đăng nhập → "Bạn không có quyền thực hiện lệnh này"
// (xoá lịch sử email, gỡ ảnh sản phẩm, lưu…), dù GET (xem) vẫn chạy.
//
// Thêm các domain của chính site do nền tảng deploy cung cấp sẵn (Vercel, Netlify) + CSRF_ORIGINS
// (danh sách thêm, cách nhau bởi dấu phẩy, vd. domain riêng https://linhfurniture.com).
type Env = Record<string, string | undefined>;

const toOrigin = (v: string | undefined): string | null => {
  const s = v?.trim();
  if (!s) return null;
  try {
    return new URL(/^https?:\/\//.test(s) ? s : `https://${s}`).origin;
  } catch {
    return null;
  }
};

export function csrfOrigins(serverURL: string, env: Env = process.env): string[] {
  const candidates = [
    serverURL,
    // Vercel (system env vars): domain production, URL của từng deploy, URL theo nhánh.
    env.VERCEL_PROJECT_PRODUCTION_URL,
    env.VERCEL_URL,
    env.VERCEL_BRANCH_URL,
    // Netlify: URL chính của site, URL deploy preview / nhánh.
    env.URL,
    env.DEPLOY_PRIME_URL,
    env.DEPLOY_URL,
    ...(env.CSRF_ORIGINS ?? '').split(','),
  ];
  return [...new Set(candidates.map(toOrigin).filter((o): o is string => Boolean(o)))];
}
