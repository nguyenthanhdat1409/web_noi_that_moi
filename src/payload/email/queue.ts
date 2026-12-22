import { after } from 'next/server';
import type { Payload, PayloadRequest } from 'payload';
import type { EmailLocale } from '../../emails/types';
import { emailEnv, isMockEmail } from './env';
import { getEmailSettings } from './settings';
import type { TemplateName } from './render';

export type RelatedDoc = { relationTo: 'orders' | 'leads' | 'appointments'; value: number | string };

type QueueArgs = {
  req: PayloadRequest;
  event: string;
  to: string[];
  locale: EmailLocale;
  subject: string;
  template: TemplateName;
  props: object;
  related?: RelatedDoc;
  /** Bỏ qua công tắc bật/tắt chung (dùng cho email thử). */
  force?: boolean;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const uniqueEmails = (list: (string | null | undefined)[]) => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const e = String(raw ?? '').trim();
    if (!EMAIL_RE.test(e) || seen.has(e.toLowerCase())) continue;
    seen.add(e.toLowerCase());
    out.push(e);
  }
  return out;
};

// Chạy job ngay sau khi trả response (không chặn request). Ngoài request Next (script seed...) thì để cron/autoRun xử lý.
function runSoon(payload: Payload, jobId: number | string) {
  const run = async () => {
    try {
      await payload.jobs.runByID({ id: jobId, overrideAccess: true, silent: true });
    } catch (err) {
      payload.logger.error({ err, msg: `[email] chạy job ${jobId} lỗi` });
    }
  };
  try {
    after(run);
  } catch {
    // Không ở trong request scope của Next → job vẫn nằm trong hàng đợi, autoRun / cron sẽ gửi.
  }
}

/**
 * Tạo bản ghi lịch sử email (status = queued) cho từng người nhận và đưa vào hàng đợi Payload Jobs.
 * Mỗi người nhận = 1 email riêng để theo dõi đã mở / bounce theo từng người.
 */
export async function queueEmail({ req, event, to, locale, subject, template, props, related, force }: QueueArgs) {
  const recipients = uniqueEmails(to);
  if (!recipients.length) return [];
  if (!force && req.context?.skipEmails) return [];

  const settings = await getEmailSettings(req, locale);
  if (!force && settings.enabled === false) return [];

  const fromName = settings.fromName?.trim();
  const from = settings.fromEmail ? (fromName ? `${fromName} <${settings.fromEmail}>` : settings.fromEmail) : emailEnv.defaultFrom;

  const ids: (number | string)[] = [];
  for (const recipient of recipients) {
    const log = await req.payload.create({
      collection: 'email-logs',
      overrideAccess: true,
      req,
      depth: 0,
      context: { skipAudit: true },
      data: {
        to: recipient,
        event: event as never,
        subject,
        status: 'queued',
        locale,
        from,
        replyTo: settings.replyTo || undefined,
        template,
        props: props as Record<string, unknown>,
        related: related as never,
        triggeredBy: req.user?.collection === 'users' ? req.user.id : undefined,
      },
    });
    // Job tạo khi giả lập không được gửi thật nếu đổi cấu hình trước lúc worker chạy.
    const input = { logId: String(log.id), mockOnly: isMockEmail() };
    const job = await req.payload.jobs.queue({ task: 'sendEmail', input, req });
    runSoon(req.payload, job.id);
    ids.push(log.id);
  }
  return ids;
}
