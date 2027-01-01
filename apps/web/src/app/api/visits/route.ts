import { recordSiteVisit, recordUserDay } from '@folix/db';
import { AREAS, NOVELTIES, SOURCES } from '@folix/schema';
import { z } from 'zod';

import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { isAutomatedClient } from '@/server/engagement/visitor';
import { isFromOwnPage, readSmallBody } from '@/server/http/request-guard';
import { checkRateLimit, checkVisitorRateLimit } from '@/server/rate-limit/rate-limit';

const bodySchema = z.strictObject({
  area: z.enum(AREAS),
  source: z.enum(SOURCES),
  /** False when this visit was counted before, and only the account is new today. */
  isVisit: z.boolean(),
  /** What the visitor is new for. Missing in a page that was opened before this existed. */
  novelty: z.enum(NOVELTIES).nullish(),
});

const MAX_BODY_BYTES = 200;

function noContent(): Response {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Counts a visit to Folix itself, and that a signed-in account was used today. Always answers 204: the
 * page never needs the result, and a uniform answer tells a script nothing.
 */
export async function POST(request: Request): Promise<Response> {
  if (isAutomatedClient(request.headers) || !isFromOwnPage(request)) return noContent();
  try {
    const parsed = bodySchema.safeParse(JSON.parse((await readSmallBody(request, MAX_BODY_BYTES)) ?? ''));
    if (!parsed.success) return noContent();
    const { area, source, isVisit, novelty = null } = parsed.data;

    if (isVisit && (await checkVisitorRateLimit('visit')).isAllowed) {
      await recordSiteVisit(db, { area, source, novelty });
    }
    const user = area === 'app' ? await getCurrentUser() : null;
    if (user && (await checkRateLimit('activeDay', user.id)).isAllowed) await recordUserDay(db, user.id);
  } catch (error) {
    if (!(error instanceof SyntaxError)) console.error('[visits] could not record a visit', error);
  }
  return noContent();
}
