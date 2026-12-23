import { randomUUID } from 'crypto';
import { Resend } from 'resend';
import type { TaskConfig } from 'payload';
import { emailEnv, isMockEmail } from './env';
import { renderEmail } from './render';

type LogDoc = {
  id: number | string;
  to: string;
  subject: string;
  status: string;
  event: string;
  from?: string | null;
  replyTo?: string | null;
  template?: string | null;
  props?: unknown;
  html?: string | null;
  attempts?: number | null;
};

let resendClient: Resend | null = null;
const getResend = () => (resendClient ??= new Resend(emailEnv.apiKey));

// Lỗi do dữ liệu (địa chỉ sai, domain chưa xác minh...) → không thử lại.
const PERMANENT = new Set(['validation_error', 'invalid_from_address', 'invalid_to_address', 'missing_required_field', 'invalid_parameter']);

/**
 * Job "sendEmail": render template React Email → gửi qua Resend (hoặc mock khi dev) → cập nhật lịch sử email.
 * Lỗi tạm thời được Payload Jobs thử lại (tối đa 3 lần, backoff).
 */
export const sendEmailTask: TaskConfig<{ input: { logId: string; mockOnly?: boolean | null }; output: { messageId: string } }> = {
  slug: 'sendEmail',
  label: 'Gửi email',
  retries: { attempts: 3, backoff: { type: 'exponential', delay: 30_000 } },
  inputSchema: [
    { name: 'logId', type: 'text', required: true },
    { name: 'mockOnly', type: 'checkbox' },
  ],
  outputSchema: [{ name: 'messageId', type: 'text' }],
  handler: async ({ input, req }) => {
    const { payload } = req;
    const log = (await payload.findByID({ collection: 'email-logs', id: input.logId, depth: 0, overrideAccess: true, req })) as unknown as LogDoc;

    // Đã gửi rồi (job chạy trùng) → bỏ qua.
    if (log.status !== 'queued' && log.status !== 'failed') return { output: { messageId: '' } };

    const update = (data: Record<string, unknown>) =>
      payload.update({ collection: 'email-logs', id: log.id, data, depth: 0, overrideAccess: true, req, context: { skipAudit: true } });

    const attempts = (log.attempts ?? 0) + 1;
    let html = log.html || '';
    let text = '';
    try {
      const rendered = await renderEmail(log.template || 'CustomerNotification', log.props);
      html = rendered.html;
      text = rendered.text;
    } catch (err) {
      await update({ status: 'failed', attempts, error: `Lỗi render template: ${(err as Error).message}` });
      return { output: { messageId: '' } };
    }

    const from = log.from || emailEnv.defaultFrom;

    if (input.mockOnly || isMockEmail()) {
      const messageId = `mock_${randomUUID()}`;
      payload.logger.info(`[email:mock] ${log.event} → ${log.to} | ${log.subject} (xem nội dung trong admin › Lịch sử email #${log.id})`);
      await update({ status: 'mock', provider: 'mock', messageId, html, attempts, sentAt: null, error: null });
      return { output: { messageId } };
    }

    const { data, error } = await getResend().emails.send(
      {
        from,
        to: [log.to],
        subject: log.subject,
        html,
        text,
        ...(log.replyTo ? { replyTo: log.replyTo } : {}),
        tags: [
          { name: 'event', value: log.event.replace(/[^a-zA-Z0-9_-]/g, '_') },
          { name: 'log_id', value: String(log.id) },
        ],
      },
      // Chống gửi trùng nếu job bị chạy lại.
      { idempotencyKey: `email-log-${log.id}` },
    );

    if (error || !data?.id?.trim()) {
      const msg = error ? `${error.name}: ${error.message}` : 'Resend không trả về id';
      await update({ status: 'failed', provider: 'resend', attempts, html, error: msg });
      if (error && PERMANENT.has(error.name)) return { output: { messageId: '' } };
      throw new Error(msg);
    }

    await update({ status: 'sent', provider: 'resend', messageId: data.id, html, attempts, sentAt: new Date().toISOString(), error: null });
    return { output: { messageId: data.id } };
  },
};
