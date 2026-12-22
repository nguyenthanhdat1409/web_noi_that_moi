import { describe, expect, it, vi } from 'vitest';
import { orderEmails } from './hooks';
import { queueEmail } from './queue';

vi.mock('./queue', () => ({ queueEmail: vi.fn() }));
vi.mock('./env', () => ({ emailEnv: { serverUrl: 'https://example.com' } }));

describe('Email xác nhận chuyển khoản', () => {
  it.each([
    [false, '0135792468', false],
    [true, '0000 0000 0000 (demo)', false],
    [true, '0135792468', true],
  ] as const)('duyệt %s, số %s', async (approved, accountNumber, visible) => {
    vi.mocked(queueEmail).mockClear();
    const bankTransfer = { approved, accountNumber, bankName: 'VCB', accountName: 'NGUYEN VAN A', transferNote: '{orderNumber}' };
    const req = {
      context: {},
      payload: {
        findGlobal: async ({ slug }: { slug: string }) => slug === 'site-settings'
          ? { bankTransfer }
          : { orderCreatedStaff: { enabled: false } },
        logger: { error: vi.fn() },
      },
    };
    await orderEmails({
      operation: 'create',
      doc: { id: 1, orderNumber: 'LF-261222-F939', paymentMethod: 'bank-transfer', customer: { email: 'a@example.com' } },
      req,
    } as unknown as Parameters<typeof orderEmails>[0]);
    expect(req.payload.logger.error).not.toHaveBeenCalled();
    expect(queueEmail).toHaveBeenCalledOnce();
    const { props } = vi.mocked(queueEmail).mock.calls[0][0];
    expect(props).toMatchObject({ payment: visible ? { note: 'LF-261222-F939' } : null });
    expect(JSON.stringify(props).includes(accountNumber)).toBe(visible);
  });
});
