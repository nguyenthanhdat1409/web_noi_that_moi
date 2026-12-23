import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { DefaultCellComponentProps, Payload, PayloadRequest, TypedUser } from 'payload';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EmailLogs } from '../collections/EmailLogs';
import { Dashboard } from '../components/Dashboard';
import { EmailSettingsStatus } from '../components/EmailSettingsStatus';
import { EmailStatusCell } from '../components/EmailStatusCell';
import { isMockEmail } from './env';
import { EMAIL_STATUS_OPTIONS } from './events';
import { queueEmail } from './queue';
import { EmailSettings } from '../globals/EmailSettings';
import { sendEmailTask } from './task';
import { applyResendEvent } from './webhook';

const send = vi.hoisted(() => vi.fn());
const config = vi.hoisted(() => ({ apiKey: '', webhookSecret: '', defaultFrom: 'Test <onboarding@resend.dev>', serverUrl: 'https://example.org' }));
vi.mock('resend', () => ({ Resend: class { emails = { send }; } }));
vi.mock('./render', () => ({ renderEmail: async () => ({ html: '<p>Test</p>', text: 'Test' }), TEMPLATES: {} }));
vi.mock('./env', () => ({
  isMockEmail: vi.fn(),
  emailEnv: config,
}));
vi.mock('@payloadcms/ui', () => ({ Gutter: 'div', useAuth: () => ({ user: null }) }));
vi.mock('next/server', () => ({ after: vi.fn() }));
vi.mock('../dashboard/stats', () => ({ getDashboardStats: async () => null, parseDashboardQuery: () => ({}) }));
vi.mock('../components/dashboard/DashboardInsights', () => ({ DashboardInsights: () => null, Skeleton: () => null }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(isMockEmail).mockReturnValue(true);
  config.apiKey = '';
  config.webhookSecret = '';
});

async function runTask(status = 'queued', input: { logId: string; mockOnly?: boolean } = { logId: '1' }) {
  const handler = sendEmailTask.handler;
  if (typeof handler !== 'function') throw new Error('Expected an inline email task');
  const payload = {
    findByID: async () => ({ id: 1, status, event: 'order.created.staff', subject: 'Test', to: 'test@example.org' }),
    update: vi.fn(),
    logger: { info: vi.fn() },
  };
  await handler({ input, req: { payload } } as unknown as Parameters<typeof handler>[0]);
  return payload.update;
}

describe('Lịch sử email', () => {
  it('không gửi thật job giả lập nếu đổi cấu hình trong lúc chờ', async () => {
    const queue = vi.fn().mockResolvedValue({ id: 2 });
    const payload = { findGlobal: async () => ({}), create: async () => ({ id: 1 }), jobs: { queue } };
    const req = { payload, context: {} } as unknown as PayloadRequest;
    await queueEmail({ req, event: 'test', to: ['test@example.org'], locale: 'vi', subject: 'Test', template: 'CustomerNotification', props: {} });
    vi.mocked(isMockEmail).mockReturnValue(false);
    const update = await runTask('queued', queue.mock.calls[0][0].input);
    expect(update.mock.calls[0][0].data.status).toBe('mock');
    expect(send).not.toHaveBeenCalled();
  });

  it('từ chối yêu cầu giả lập từ trang cũ nếu đã chuyển sang gửi thật', async () => {
    vi.mocked(isMockEmail).mockReturnValue(false);
    const req = { user: { roles: ['admin'] }, json: async () => ({ to: 'test@example.org', mock: true }) } as unknown as PayloadRequest;
    const endpoints = EmailSettings.endpoints;
    if (!endpoints) throw new Error('Thiếu endpoint email thử');
    const response = await endpoints[0].handler(req);
    expect(response.status).toBe(409);
  });

  it('ghi mock là trạng thái kết thúc, giữ nội dung và không gọi Resend', async () => {
    expect(EMAIL_STATUS_OPTIONS).toContainEqual(expect.objectContaining({ value: 'mock' }));
    const update = await runTask();
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: 'mock', provider: 'mock', sentAt: null, html: '<p>Test</p>' }),
    }));
    vi.mocked(isMockEmail).mockReturnValue(false);
    expect(await runTask('mock')).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('Resend nhận yêu cầu chỉ ghi sent, chưa ghi delivered', async () => {
    vi.mocked(isMockEmail).mockReturnValue(false);
    send.mockResolvedValueOnce({ data: { id: 'fake-id' } });
    const update = await runTask();
    expect(send).toHaveBeenCalledOnce();
    expect(update.mock.calls[0][0].data).toMatchObject({ status: 'sent', provider: 'resend', sentAt: expect.any(String) });
    expect(update.mock.calls[0][0].data).not.toHaveProperty('deliveredAt');
  });

  it('không ghi đã gửi nếu Resend không trả về mã email', async () => {
    vi.mocked(isMockEmail).mockReturnValue(false);
    send.mockResolvedValueOnce({ data: { id: ' ' } });
    await expect(runTask()).rejects.toThrow('Resend không trả về id');
  });

  it('sửa hiển thị log cũ cả trên chi tiết và cột trạng thái', async () => {
    const doc = { status: 'sent', provider: 'mock', sentAt: '2026-01-01' };
    const read = EmailLogs.hooks!.afterRead![0];
    expect(await read({ doc: { ...doc } } as never)).toMatchObject({ status: 'mock', sentAt: null });
    const cell = (provider: string) => renderToStaticMarkup(createElement(EmailStatusCell, {
      rowData: { provider }, cellData: 'sent',
    } as unknown as DefaultCellComponentProps));
    expect(cell('mock')).toContain('Giả lập – chưa gửi');
    expect(cell('resend')).toContain('Đã gửi');
  });

  it.each(['read', 'count'])('%s lọc theo trạng thái hiển thị trước khi phân trang', async (operation) => {
    const sent = { status: { equals: 'sent' } };
    const mock = { status: { equals: 'mock' } };
    const args = { where: { or: [sent, mock] } };
    await EmailLogs.hooks!.beforeOperation![0]({ operation, args } as never);
    const real = { provider: { not_equals: 'mock' } };
    expect(args.where.or).toEqual([
      { and: [real, sent] },
      { or: [{ provider: { equals: 'mock' } }, { and: [real, mock] }] },
    ]);
  });

  it('bỏ qua webhook gắn nhầm log giả lập qua log_id', async () => {
    const find = vi.fn().mockResolvedValueOnce({ docs: [] }).mockResolvedValueOnce({ docs: [{ provider: 'mock', status: 'sent' }] });
    const update = vi.fn();
    const event = { type: 'email.delivered', data: { email_id: 'fake-id', tags: { log_id: '1' } } };
    expect(await applyResendEvent({ find, update } as unknown as Payload, event, 'evt')).toBe('ignored');
    expect(update).not.toHaveBeenCalled();
  });
});

describe('Cảnh báo email trong admin', () => {
  it('phân biệt thiếu khoá và ép mock, không lộ giá trị khoá', () => {
    const missing = renderToStaticMarkup(createElement(EmailSettingsStatus, {}));
    expect(missing).toContain('Thiếu RESEND_API_KEY');
    expect(missing).toContain('chưa có RESEND_WEBHOOK_SECRET');
    expect(missing).toContain('Hãy đặt Email người gửi hoặc EMAIL_FROM');
    expect(missing).toContain('Tạo email giả lập');

    config.apiKey = 'fake-api-secret';
    config.webhookSecret = 'fake-webhook-secret';
    const forced = renderToStaticMarkup(createElement(EmailSettingsStatus, { data: { fromEmail: 'staff@example.org' } }));
    expect(forced).toContain('EMAIL_MOCK=true');
    expect(forced).toContain('staff@example.org');
    expect(forced).not.toMatch(/fake-|Thiếu RESEND_API_KEY|Hãy đặt Email người gửi/);
  });

  it('cảnh báo trên Tổng quan khi mock, chỉ admin có link cấu hình', () => {
    const payload = { find: async () => ({ docs: [] }) } as unknown as Payload;
    const dashboard = (role: 'admin' | 'sale') => renderToStaticMarkup(createElement(Dashboard, { payload, user: { roles: [role] } as TypedUser }));
    expect(dashboard('admin')).toContain('/admin/globals/email-settings');
    expect(dashboard('sale')).toContain('Email đang ở chế độ giả lập');
    expect(dashboard('sale')).not.toContain('/admin/globals/email-settings');
    vi.mocked(isMockEmail).mockReturnValue(false);
    expect(dashboard('admin')).not.toContain('Email đang ở chế độ giả lập');
  });

  it('kiểm tra người nhận nội bộ theo loại thông báo đã bật', () => {
    const html = renderToStaticMarkup(createElement(EmailSettingsStatus, { data: {
      staffRecipients: [{ email: 'staff@example.org', events: ['order'] }],
      leadCreatedStaff: { enabled: false },
    } }));
    expect(html).toContain('Chưa có người nhận nội bộ cố định cho lịch hẹn.');
  });
});
