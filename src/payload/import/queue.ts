import { after } from 'next/server';
import { sql } from '@payloadcms/db-postgres';
import { commitTransaction, createLocalReq, initTransaction, killTransaction, type PayloadRequest, type Payload, type Endpoint, type TaskConfig } from 'payload';
import type { ProductImport } from '../../payload-types';
import { importCheckedFile, type CheckedFile, type RowResult } from './productExcel';
import { hasRole, isAdminUser } from '../access';

type Input = { importId: number; offset: number; adminId: number };
type State = CheckedFile & {
  progress: { done: number; total: number; running: boolean };
  nextJob?: number | string;
};
type Session = { db: { execute(query: ReturnType<typeof sql>): Promise<unknown> } };
const collection = 'product-imports';
const chunkSize = 10;
const pending = (r: RowResult) => r.action === 'would-create' || r.action === 'would-update';

export function chooseRows(snapshot: CheckedFile, selection: unknown): State | null {
  if (!Array.isArray(selection) || !selection.length || selection.length > snapshot.rows.length ||
    !selection.every(n => Number.isSafeInteger(n))) return null;
  const selected = new Set(selection);
  if (selected.size !== selection.length || snapshot.results.filter(r => pending(r) && selected.has(r.row)).length !== selected.size) return null;
  const results = snapshot.results.map(r => pending(r) && !selected.has(r.row)
    ? { ...r, action: 'skipped' as const, message: 'Không chọn nhập' } : r);
  return { rows: snapshot.rows, results, progress: { done: 0, total: selected.size, running: true } };
}

async function transaction<T>(payload: Payload, id: number, fn: (req: PayloadRequest, doc: ProductImport, db: Session['db']) => Promise<T>) {
  const req = await createLocalReq({}, payload);
  if (!await initTransaction(req)) throw new Error('Không thể bắt đầu giao dịch import.');
  try {
    const sessions = (payload.db as unknown as { sessions: Record<string, Session> }).sessions;
    const { db } = sessions[await req.transactionID!];
    await db.execute(sql`SELECT id FROM product_imports WHERE id = ${id} FOR UPDATE`);
    const doc = await payload.findByID({ collection, id, depth: 0, req });
    const result = await fn(req, doc, db);
    if (!req.transactionID) throw new Error('Giao dịch đã bị hủy.');
    await commitTransaction(req);
    return result;
  } catch (error) {
    await killTransaction(req);
    throw error;
  }
}

async function checkpoint(req: PayloadRequest, input: Input, state: State) {
  const { payload } = req;
  const count = (action: RowResult['action']) => state.results.filter(r => r.action === action).length;
  const created = count('created'), updated = count('updated'), failed = count('failed');
  const rowErrors = state.results.filter(r => r.action === 'failed' || (r.message && ['updated','created'].includes(r.action)))
    .map(({row, code, message}) => ({row, code, message}));
  const running = state.results.some(pending);
  state.progress.running = running;
  state.progress.done = state.progress.total - state.results.filter(pending).length;
  if (running) {
    const job = await payload.jobs.queue({ task: 'importProducts', input: { ...input, offset: state.progress.done }, req });
    state.nextJob = job.id;
  } else delete state.nextJob;
  await payload.update({
    collection, id: input.importId, req, depth: 0, overrideAccess: true,
    data: { details: state as ProductImport['details'], dryRun: false, created, updated, skipped: count('skipped'), failed, rowErrors,
      status: running ? 'checked' : !rowErrors.length ? 'success' : created + updated ? 'partial' : 'failed' },
  });
  return state.nextJob;
}

// Each committed batch owns exactly one continuation. Cron can pick it up if this request ends.
function startWorker(payload: Payload, id: number, job: number | string) {
  try {
    after(async () => {
      const until = Date.now() + 40000;
      let next: number | string | undefined = job;
      while (next && Date.now() < until) {
        await payload.jobs.runByID({ id: next, silent: true });
        const doc = await payload.findByID({ collection, id, depth: 0 });
        const following = (doc.details as State)?.nextJob;
        if (following === next) break;
        next = following;
      }
    });
  } catch {
    // Outside Next request context, Payload autoRun / cron consumes the durable job.
  }
}

// If a serverless invocation ends, continue only its persisted job, never client-supplied work.
export const resumeImport: Endpoint = {
  path: '/:id/resume', method: 'post',
  handler: async req => {
    if (!isAdminUser(req)) return new Response(null, { status: 403 });
    const id = Number(req.routeParams?.id);
    if (!Number.isSafeInteger(id) || id < 1) return new Response(null, { status: 400 });
    const doc = await req.payload.findByID({ collection, id, depth: 0 });
    const state = doc.details as State;
    if (doc.dryRun || doc.status !== 'checked' || req.headers.get('x-confirm-import') !== doc.updatedAt ||
        !state?.progress?.running || !state.nextJob) return new Response(null, { status: 409 });
    startWorker(req.payload, id, state.nextJob);
    return new Response(null, { status: 202 });
  },
};

export async function enqueueImport(payload: Payload, id: number, stamp: string, selection: unknown, adminId: number) {
  const job = await transaction(payload, id, async (req, doc) => {
    if (!doc.dryRun || doc.status !== 'checked' || doc.updatedAt !== stamp) return;
    const state = chooseRows(doc.details as CheckedFile, selection);
    if (!state) return;
    return checkpoint(req, { importId: id, offset: 0, adminId }, state);
  });
  if (!job) return false;
  startWorker(payload, id, job);
  return true;
}

async function runChunk(payload: Payload, input: Input, errorMessage?: string) {
  return transaction(payload, input.importId, async (req, doc, db) => {
    const state = doc.details as State;
    if (doc.dryRun || doc.status !== 'checked' || !state.progress?.running || state.progress.done !== input.offset) return;
    const results = state.results.filter(pending).slice(0, chunkSize);
    const numbers = new Set(results.map(r => r.row));
    const rows = state.rows.filter(r => numbers.has(r.row));
    if (!errorMessage) {
      const user = await payload.findByID({ collection: 'users', id: input.adminId, req, depth: 0 });
      if (!hasRole(user, 'admin')) throw new Error('Quyền quản trị đã thay đổi.');
      req.user = { ...user, collection: 'users' };
      const ids = results.flatMap(r => r.id != null ? [Number(r.id)] : []).sort((a,b) => a-b);
      if (ids.length) {
        const list = sql.join(ids.map(id => sql`${id}`), sql`, `);
        await db.execute(sql`SELECT id FROM products WHERE id IN (${list}) ORDER BY id FOR UPDATE`);
        await db.execute(sql`SELECT id FROM "_products_v" WHERE parent_id IN (${list}) AND latest ORDER BY id FOR UPDATE`);
      }
      const result = await importCheckedFile(payload, { rows, results }, {
        req, mode: doc.mode, publish: doc.publishMode === 'published', dryRun: false, user: req.user,
      });
      if (!req.transactionID) throw new Error('Giao dịch đã bị hủy.');
      if (result.details.length === results.length) {
        const byRow = new Map(result.details.map(r => [r.row, r]));
        state.results = state.results.map(r => byRow.get(r.row) ?? r);
      } else errorMessage = result.errors[0]?.message ?? 'Dữ liệu đã thay đổi. Hãy kiểm tra lại.';
    }
    if (errorMessage) {
      for (const r of results) Object.assign(r, { action: 'failed', message: errorMessage });
    }
    return checkpoint(req, input, state);
  });
}

export const importTask: TaskConfig<{ input: Input; output: { completed: boolean } }> = {
  slug: 'importProducts', label: 'Nhập sản phẩm từ Excel',
  retries: { attempts: 3, backoff: { type: 'exponential', delay: 10000 } },
  inputSchema: [
    { name: 'importId', type: 'number', required: true },
    { name: 'offset', type: 'number', required: true },
    { name: 'adminId', type: 'number', required: true },
  ],
  outputSchema: [{ name: 'completed', type: 'checkbox', required: true }],
  handler: async ({ req, input }) => {
    try { await runChunk(req.payload, input); }
    catch (error) {
      req.payload.logger.error(error);
      await runChunk(req.payload, input, 'Lô này chưa được ghi. Hãy tải file lỗi và kiểm tra lại.');
    }
    return { output: { completed: true } };
  },
};
