import type { Payload } from 'payload';
import { ERROR_STATUSES, STATUS_RANK } from './events';

// Sự kiện webhook Resend → trạng thái trong lịch sử email.
const EVENT_STATUS: Record<string, string> = {
  'email.sent': 'sent',
  'email.delivered': 'delivered',
  'email.delivery_delayed': 'delivery_delayed',
  'email.opened': 'opened',
  'email.clicked': 'clicked',
  'email.bounced': 'bounced',
  'email.complained': 'complained',
  'email.failed': 'failed',
  'email.suppressed': 'failed',
};

export type ResendWebhookEvent = {
  type: string;
  created_at?: string;
  data?: {
    email_id?: string;
    to?: string[];
    subject?: string;
    created_at?: string;
    tags?: Record<string, string> | { name: string; value: string }[];
    bounce?: { message?: string; subType?: string; type?: string };
    click?: { link?: string; timestamp?: string; ipAddress?: string; userAgent?: string };
    open?: { timestamp?: string; ipAddress?: string; userAgent?: string };
    failed?: { reason?: string };
    [key: string]: unknown;
  };
};

type LogDoc = {
  id: number | string;
  status: string;
  provider?: string | null;
  messageId?: string | null;
  openCount?: number | null;
  clickCount?: number | null;
  openedAt?: string | null;
  clickedAt?: string | null;
  deliveredAt?: string | null;
  sentAt?: string | null;
  events?: { type?: string | null; at?: string | null; webhookId?: string | null; detail?: unknown }[] | null;
};

const tagValue = (tags: unknown, name: string): string | undefined => {
  if (!tags || typeof tags !== 'object') return undefined;
  if (Array.isArray(tags)) return (tags as { name: string; value: string }[]).find((t) => t.name === name)?.value;
  return (tags as Record<string, string>)[name];
};

// Không hạ trạng thái (vd. "delivered" đến muộn sau "opened"); trạng thái lỗi luôn được ghi.
export function nextStatus(current: string, incoming: string) {
  if (ERROR_STATUSES.has(incoming)) return incoming;
  if (ERROR_STATUSES.has(current)) return current;
  const a = STATUS_RANK[current] ?? -1;
  const b = STATUS_RANK[incoming] ?? -1;
  return b > a ? incoming : current;
}

export type ApplyResult = 'updated' | 'duplicate' | 'not_found' | 'ignored';

export async function applyResendEvent(payload: Payload, evt: ResendWebhookEvent, webhookId: string): Promise<ApplyResult> {
  const incoming = EVENT_STATUS[evt.type];
  const data = evt.data ?? {};
  if (!incoming || !data.email_id) return 'ignored';

  let found = await payload.find({
    collection: 'email-logs',
    where: { messageId: { equals: data.email_id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  // Webhook đến trước khi job kịp lưu messageId → tìm theo tag log_id.
  const logId = tagValue(data.tags, 'log_id');
  if (!found.docs.length && logId) {
    found = await payload.find({ collection: 'email-logs', where: { id: { equals: logId } }, limit: 1, depth: 0, overrideAccess: true });
  }
  const log = found.docs[0] as unknown as LogDoc | undefined;
  if (!log) return 'not_found';
  if (log.provider === 'mock' || log.status === 'mock') return 'ignored';

  const events = log.events ?? [];
  if (webhookId && events.some((e) => e.webhookId === webhookId)) return 'duplicate';

  const at = data.open?.timestamp || data.click?.timestamp || evt.created_at || new Date().toISOString();
  const detail: Record<string, unknown> = {};
  if (data.bounce) detail.bounce = data.bounce;
  if (data.click) detail.click = { link: data.click.link, userAgent: data.click.userAgent };
  if (data.open) detail.open = { userAgent: data.open.userAgent };
  if (data.failed) detail.failed = data.failed;

  const update: Record<string, unknown> = {
    status: nextStatus(log.status, incoming),
    events: [
      ...events.map((e) => ({ type: e.type, at: e.at, webhookId: e.webhookId, detail: e.detail })),
      { type: evt.type.replace(/^email\./, ''), at, webhookId, detail: Object.keys(detail).length ? detail : undefined },
    ].slice(-100),
  };
  if (!log.messageId) update.messageId = data.email_id;

  switch (incoming) {
    case 'sent':
      if (!log.sentAt) update.sentAt = at;
      break;
    case 'delivered':
      update.deliveredAt = at;
      break;
    case 'opened':
      update.openCount = (log.openCount ?? 0) + 1;
      if (!log.openedAt) update.openedAt = at;
      break;
    case 'clicked':
      update.clickCount = (log.clickCount ?? 0) + 1;
      if (!log.clickedAt) update.clickedAt = at;
      break;
    case 'bounced':
      update.bouncedAt = at;
      update.error = [data.bounce?.type, data.bounce?.subType, data.bounce?.message].filter(Boolean).join(' · ') || 'Bounced';
      break;
    case 'complained':
      update.error = 'Người nhận báo email là spam';
      break;
    case 'failed':
      update.error = data.failed?.reason || evt.type;
      break;
  }

  await payload.update({ collection: 'email-logs', id: log.id, data: update, depth: 0, overrideAccess: true, context: { skipAudit: true } });
  return 'updated';
}
