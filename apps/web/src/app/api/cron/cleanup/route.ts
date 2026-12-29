import { timingSafeEqual } from 'node:crypto';

import { cleanUpExpired } from '@folix/db';

import { env } from '@/env';
import { db } from '@/server/db';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Whether the request carries the secret Vercel sends with every scheduled call. */
function isFromScheduler(request: Request): boolean {
  if (!env.CRON_SECRET) return false;
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Clears what has run out, once a day (vercel.json). Without a CRON_SECRET it is closed to
 * everyone, and nothing depends on it running: expired rows are never honoured.
 */
export async function GET(request: Request): Promise<Response> {
  if (!isFromScheduler(request)) {
    return Response.json({ status: 'unauthorized' }, { status: 401, headers: NO_STORE });
  }
  const removed = await cleanUpExpired(db);
  console.warn('[cleanup] done', removed);
  return Response.json({ status: 'ok' }, { headers: NO_STORE });
}
