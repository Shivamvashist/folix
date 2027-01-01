import { timingSafeEqual } from 'node:crypto';

import {
  cleanUpExpired,
  type DomainToCheck,
  listLiveDomains,
  listPagesToUpdate,
  listWaitingDomains,
} from '@folix/db';

import { env } from '@/env';
import { checkDomain } from '@/server/addresses/check-domain';
import { CAN_CONNECT_DOMAINS } from '@/server/addresses/hosts';
import { db } from '@/server/db';
import { updateLivePage } from '@/server/portfolio/update-live-page';

const NO_STORE = { 'Cache-Control': 'no-store' };

/** Pages brought up to date in one run. The rest has its turn tomorrow. */
const MAX_PAGES = 100;

/** Domains looked at in one run: each one takes a second or two. */
const MAX_WAITING_DOMAINS = 20;
/** Of the ones that work, each takes one question. */
const MAX_LIVE_DOMAINS = 80;
/** Looked at together. The service that hosts us allows about a hundred questions a minute. */
const DOMAINS_AT_ONCE = 4;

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

/** Looks at each domain, a few at a time. Returns how many are live and lead here. */
async function lookAtDomains(
  domains: readonly DomainToCheck[],
): Promise<{ looked: number; working: number }> {
  let working = 0;
  for (let start = 0; start < domains.length; start += DOMAINS_AT_ONCE) {
    await Promise.all(
      domains.slice(start, start + DOMAINS_AT_ONCE).map(async (domain) => {
        try {
          const state = await checkDomain(domain);
          if (state?.status === 'live' && !state.isBroken) working += 1;
        } catch (error) {
          console.error('[cleanup] a domain could not be checked', {
            portfolioId: domain.portfolioId,
            error,
          });
        }
      }),
    );
  }
  return { looked: domains.length, working };
}

/**
 * Puts pages on domains that became ready after their owner had closed the window, and notices the ones that
 * have stopped leading here.
 */
async function catchUpDomains() {
  if (!CAN_CONNECT_DOMAINS) return null;
  return {
    waiting: await lookAtDomains(await listWaitingDomains(db, MAX_WAITING_DOMAINS)),
    live: await lookAtDomains(await listLiveDomains(db, MAX_LIVE_DOMAINS)),
  };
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
  const domains = await catchUpDomains();
  console.warn('[cleanup] done', { ...removed, pages, domains });
  return Response.json({ status: 'ok' }, { headers: NO_STORE });
}
