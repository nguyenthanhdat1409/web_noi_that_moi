import type { Payload } from 'payload';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BankWarning } from '../components/Dashboard';

vi.mock('@payloadcms/ui', () => ({ Gutter: 'div' }));
vi.mock('./stats', () => ({}));
vi.mock('../components/dashboard/DashboardInsights', () => ({}));

const bank = { approved: true, bankName: 'VCB', accountName: 'NGUYEN VAN A', accountNumber: '0135792468' };

async function warning(findGlobal: (query: { locale: string }) => Promise<unknown>) {
  return renderToStaticMarkup(await BankWarning({ payload: { findGlobal } as unknown as Payload }));
}

describe('Cảnh báo chuyển khoản trong Tổng quan', () => {
  it('ẩn cảnh báo khi cả hai ngôn ngữ đều cho phép chuyển khoản', async () => {
    expect(await warning(async () => ({ bankTransfer: bank }))).toBe('');
  });

  it('chỉ rõ bản dịch còn thông tin demo, không hiện số tài khoản', async () => {
    const html = await warning(async ({ locale }) => ({
      bankTransfer: { ...bank, transferNote: locale === 'en' ? 'Do not transfer' : '{orderNumber}' },
    }));
    expect(html).toContain('tiếng Anh');
    expect(html).not.toContain('tiếng Việt');
    expect(html).not.toContain(bank.accountNumber);
  });

  it('dẫn đến cấu hình khi chưa duyệt', async () => {
    const html = await warning(async () => ({ bankTransfer: { ...bank, approved: false } }));
    expect(html).toContain('role="alert"');
    expect(html).toContain('tiếng Việt và tiếng Anh');
    expect(html).toContain('/admin/globals/site-settings');
  });

  it('phân biệt lỗi đọc dữ liệu với tài khoản chưa duyệt', async () => {
    const html = await warning(async () => { throw new Error('unavailable'); });
    expect(html).toContain('Không thể kiểm tra');
    expect(html).not.toContain('đang tắt');
  });
});
