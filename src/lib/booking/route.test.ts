import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GET, POST } from '@/app/(frontend)/api/booking/route';

const mocks = vi.hoisted(() => ({
  payload: { create: vi.fn(), count: vi.fn(), findGlobal: vi.fn(), find: vi.fn() },
  rollback: vi.fn(), commit: vi.fn(), lock: vi.fn(),
}));
vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('./locks', () => ({ lockKey: mocks.lock }));
vi.mock('payload', () => ({
  getPayload: () => mocks.payload,
  createLocalReq: ({ context }: { context: object }) => ({ payload: mocks.payload, context }),
  initTransaction: () => true, killTransaction: mocks.rollback, commitTransaction: mocks.commit,
}));

const post = (extra = {}) => POST(new Request('https://example.com/api/booking', {
  method: 'POST', body: JSON.stringify({
    phone: '+84 901-234-567', name: 'An', date: '2027-01-02', time: '09:00', locale: 'en', ...extra,
  }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers().setSystemTime(new Date('2027-01-01T01:00Z'));
  mocks.payload.findGlobal.mockResolvedValue({ bookingClosures: [{ date: '2027-01-03' }] });
  mocks.payload.count.mockResolvedValue({ totalDocs: 0 });
  mocks.payload.create.mockResolvedValue({ id: 45 });
});
afterEach(() => { vi.useRealTimers(); });

it('discloses only days and availability, never contact data', async () => {
  mocks.payload.find.mockResolvedValue({ docs: [{ scheduledAt: '2027-01-02T02:00Z', phone: '0901234567' }] });
  const res = await GET();
  const json = await res.json();
  expect(json.days[1].slots[0]).toEqual({ time: '09:00', full: true });
  expect(json.days[2].slots).toEqual([]);
  expect(JSON.stringify(json)).not.toContain('0901234567');
  expect(mocks.payload.find.mock.calls[0][0].where.and[0].status.in).toEqual(['scheduled', 'confirmed']);
});

it('uses published product text, sends email to the appointment hook and commits both records together', async () => {
  mocks.payload.find.mockResolvedValue({ docs: [{ id: 4, name: 'Bed', code: 'A', variants: [{ code: 'B' }] }] });
  const res = await post({ email: 'an@example.com', productId: 4, variantCode: 'B', product: 'Wrong' });
  expect(res.status).toBe(200);
  const [lead, visit] = mocks.payload.create.mock.calls.map(([arg]) => arg);
  expect(lead.req.context.suppressLeadEmails).toBe(true);
  expect(visit.req).toBe(lead.req);
  expect(visit.data).toMatchObject({
    lead: 45, phone: '0901234567', product: 4, productText: 'Bed · A · B',
    language: 'en', email: 'an@example.com', scheduledAt: '2027-01-02T02:00:00.000Z',
  });
  expect(mocks.commit).toHaveBeenCalledWith(lead.req);
});

it('rechecks capacity after the transaction lock and rejects a full slot without creating a lead', async () => {
  mocks.payload.count.mockResolvedValue({ totalDocs: 1 });
  expect((await post()).status).toBe(409);
  expect(mocks.lock.mock.invocationCallOrder[0]).toBeLessThan(mocks.payload.count.mock.invocationCallOrder[0]);
  expect(mocks.rollback).toHaveBeenCalledOnce();
  expect(mocks.payload.create).not.toHaveBeenCalled();
});

it.each([{ date: '2027-01-03' }, { date: '2027-01-31' }, { date: '2026-12-31' }, { time: '12:00' },
  { email: 'bad' }, { date: '2027-02-30' }, { time: '' }])('rejects invalid or unavailable requests %j', async (extra) => {
  expect([400, 409]).toContain((await post(extra)).status);
  expect(mocks.payload.create).not.toHaveBeenCalled();
});

it('rolls back a failed appointment with its lead', async () => {
  mocks.payload.create.mockResolvedValueOnce({ id: 5 }).mockRejectedValueOnce(new Error());
  expect((await post()).status).toBe(500);
  expect(mocks.rollback).toHaveBeenCalledOnce();
  expect(mocks.commit).not.toHaveBeenCalled();
});

it('serializes two requests for the last place and creates one appointment', async () => {
  // Simulate the transaction lock and READ COMMITTED visibility without a database.
  let release!: () => void;
  const committed = new Promise<void>((resolve) => { release = resolve; });
  let occupied = 0;
  mocks.lock.mockResolvedValueOnce(undefined).mockImplementationOnce(() => committed);
  mocks.payload.count.mockImplementation(async () => ({ totalDocs: occupied }));
  mocks.commit.mockImplementation(() => { occupied++; release(); });
  const responses = await Promise.all([post(), post({ name: 'Bình' })]);
  expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
  expect(mocks.lock.mock.calls[0][1]).toEqual(mocks.lock.mock.calls[1][1]);
  expect(mocks.payload.create.mock.calls.map(([input]) => input.collection)).toEqual(['leads', 'appointments']);
});
