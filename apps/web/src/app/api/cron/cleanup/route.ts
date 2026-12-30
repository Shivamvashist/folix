import { timingSafeEqual } from 'node:crypto';

import { cleanUpExpired, listPagesToUpdate } from '@folix/db';

import { env } from '@/env';
import { db } from '@/server/db';
import { updateLivePage } from '@/server/portfolio/update-live-page';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Pages brought up to date in one run. The rest has its turn tomorrow. */
const MAX_PAGES = 100;

/** Whether the request carries the secret Vercel sends with every scheduled call. */
function isFromScheduler(request: Request): boolean {
  if (!env.CRON_SECRET) return false;
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  const given = Buffer.from(request.headers.get('authorization') ?? '');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Updates the pages that publish by themselves and were left behind when a browser closed too soon. */
async function catchUpPages(): Promise<{ updated: number; refused: number }> {
  const counts = { updated: 0, refused: 0 };
  for (const page of await listPagesToUpdate(db, MAX_PAGES)) {
    try {
      const result = await updateLivePage({ ...page, isAutomatic: true });
      counts[result.ok ? 'updated' : 'refused'] += 1;
    } catch (error) {
      counts.refused += 1;
      console.error('[cleanup] a page could not be updated', { portfolioId: page.portfolioId, error });
    }
  }
  return counts;
}

/**
 * Clears what has run out and catches up on live pages, once a day (vercel.json). Without a CRON_SECRET
 * it is closed to everyone, and nothing breaks: expired rows are never honoured, and an editor that is
 * opened again catches up by itself.
 */
export async function GET(request: Request): Promise<Response> {
  if (!isFromScheduler(request)) {
    return Response.json({ status: 'unauthorized' }, { status: 401, headers: NO_STORE });
  }
  const removed = await cleanUpExpired(db);
  const pages = await catchUpPages();
  console.warn('[cleanup] done', { ...removed, pages });
  return Response.json({ status: 'ok' }, { headers: NO_STORE });
}
