// Biến môi trường cho email. Thiếu RESEND_API_KEY (hoặc EMAIL_MOCK=true) → chế độ "mock":
// không gửi thật, chỉ ghi log console + lưu nội dung để xem trong admin. Dùng khi dev local.
export const emailEnv = {
  get apiKey() {
    return process.env.RESEND_API_KEY?.trim() || '';
  },
  get webhookSecret() {
    return process.env.RESEND_WEBHOOK_SECRET?.trim() || '';
  },
  get defaultFrom() {
    return process.env.EMAIL_FROM?.trim() || "Linh's Furniture <onboarding@resend.dev>";
  },
  get serverUrl() {
    return (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/$/, '');
  },
  get cronSecret() {
    return process.env.CRON_SECRET || '';
  },
};

export const isMockEmail = () => !emailEnv.apiKey || process.env.EMAIL_MOCK?.trim().toLowerCase() === 'true';
