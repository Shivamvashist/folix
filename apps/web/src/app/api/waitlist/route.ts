import { joinWaitlist } from '@folix/db';
import { waitlistInputSchema } from '@folix/schema';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { db } from '@/server/db';
import { isFromOwnPage, readSmallBody } from '@/server/http/request-guard';
import { checkVisitorRateLimit, getRetryHeaders } from '@/server/rate-limit/rate-limit';

/** Room for a thousand letters of feedback in any script, with each one escaped. */
const MAX_BODY_BYTES = 16_000;

function answer(result: ActionResult, status: number, headers?: HeadersInit): Response {
  return Response.json(result, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

/**
 * Puts somebody on the waitlist. Public: no sign-in. An address, and not a server action: the page is
 * shared widely and stays open in tabs, and an action of an older deployment may not exist any more.
 * The answer is the same for somebody who was on the list already.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isFromOwnPage(request)) return answer(fail('forbidden', 'Open the waitlist page to join.'), 403);

  let raw: unknown;
  try {
    raw = JSON.parse((await readSmallBody(request, MAX_BODY_BYTES)) ?? '');
  } catch {
    return answer(fail('validation', 'That could not be read. Reload the page and try again.'), 400);
  }
  const parsed = waitlistInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      (fieldErrors[String(issue.path[0] ?? 'form')] ??= []).push(issue.message);
    }
    return answer(fail('validation', 'Check the highlighted fields.', fieldErrors), 400);
  }

  const { name, email, price, feedback, trap } = parsed.data;
  // A bot filled the hidden field: answer as if it worked, store nothing.
  if (trap !== '') return answer(ok(), 200);

  try {
    const limit = await checkVisitorRateLimit('waitlist');
    if (!limit.isAllowed) {
      const message = 'Many people joined from your network just now. Try again in an hour.';
      return answer(fail('rateLimited', message), 429, getRetryHeaders(limit));
    }
    await joinWaitlist(db, { name, email, monthlyPriceInr: price, feedback: feedback || null });
  } catch (error) {
    // The code and not the message: a database error repeats the entry, and that does not belong in a log.
    const cause = error instanceof Error ? error.cause : undefined;
    const code = cause && typeof cause === 'object' && 'code' in cause ? cause.code : 'unknown';
    console.error('[waitlist] could not save an entry, database code', code);
    return answer(fail('internal', 'We could not save that. Try again in a moment.'), 500);
  }
  return answer(ok(), 200);
}
