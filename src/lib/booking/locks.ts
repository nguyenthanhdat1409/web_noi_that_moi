import type { PayloadRequest } from 'payload';
import { sql } from '@payloadcms/db-postgres';

// Use the same Postgres session as Payload so locks last through commit/rollback.
async function transaction(req: PayloadRequest) {
  const id = await req.transactionID;
  const adapter = req.payload.db as unknown as {
    sessions?: Record<string | number, { db: { execute: (query: ReturnType<typeof sql>) => Promise<unknown> } }>;
  };
  const session = id && adapter.sessions?.[id];
  if (!session) throw new Error('Booking and customer locks require a transaction');
  return session.db;
}

export async function lockKey(req: PayloadRequest, key: string) {
  const db = await transaction(req);
  await db.execute(sql`SELECT pg_advisory_xact_lock(347, hashtext(${key}))`);
}

export async function lockLead(req: PayloadRequest, id: number | string) {
  const db = await transaction(req);
  await db.execute(sql`SELECT id FROM leads WHERE id = ${id} FOR UPDATE`);
}
