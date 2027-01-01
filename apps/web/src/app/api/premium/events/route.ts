import { recordPremiumEvent } from '@folix/db';
import { PREMIUM_FEATURES, PREMIUM_PLACES, templateIdSchema } from '@folix/schema';
import { z } from 'zod';

import { IS_PREMIUM_ON } from '@/config/premium';
import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { isFromOwnPage, readSmallBody } from '@/server/http/request-guard';
import { checkRateLimit } from '@/server/rate-limit/rate-limit';

const bodySchema = z.strictObject({
  feature: z.enum(PREMIUM_FEATURES).nullable(),
  place: z.enum(PREMIUM_PLACES),
  /** That somebody wants a pass is an action of its own, which answers. */
  step: z.enum(['seen', 'opened']),
  detail: templateIdSchema.optional(),
});

const MAX_BODY_BYTES = 200;

/**
 * Notes that a signed-in person met something premium. A route and not an action, so it never holds up
 * what they do next, and it gets here when the page changes. Always answers 204.
 */
export async function POST(request: Request): Promise<Response> {
  const done = new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  if (!IS_PREMIUM_ON || !isFromOwnPage(request)) return done;
  try {
    const parsed = bodySchema.safeParse(JSON.parse((await readSmallBody(request, MAX_BODY_BYTES)) ?? ''));
    const user = parsed.success ? await getCurrentUser() : null;
    if (!parsed.success || !user) return done;
    if (!(await checkRateLimit('premiumEvent', user.id)).isAllowed) return done;
    const { detail = null, ...event } = parsed.data;
    await recordPremiumEvent(db, { userId: user.id, ...event, detail });
  } catch (error) {
    if (!(error instanceof SyntaxError)) console.error('[premium] could not note an event', error);
  }
  return done;
}
