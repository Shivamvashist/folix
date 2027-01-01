import { z } from 'zod';

import { checkDomain } from '@/server/addresses/check-domain';
import { CAN_CONNECT_DOMAINS } from '@/server/addresses/hosts';
import { getCurrentUser } from '@/server/auth/session';
import { isFromOwnPage, readSmallBody } from '@/server/http/request-guard';
import { limitAction } from '@/server/rate-limit/limit-action';
import { checkRateLimit, EVERYONE } from '@/server/rate-limit/rate-limit';

const bodySchema = z.strictObject({ portfolioId: z.uuid() });
const MAX_BODY_BYTES = 200;

const answer = (body: object, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const refuse = (status: number, message: string) => answer({ error: { message } }, status);

function parseJson(text: string | null): unknown {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return null;
  }
}

/**
 * Looks at the domain of a portfolio, and puts the page on it when everything is in place. A route and not an
 * action: the editor asks every half minute, and actions wait for each other, which would hold up saving.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isFromOwnPage(request)) return refuse(403, 'Check your domain from the editor.');
  const user = await getCurrentUser();
  if (!user) return refuse(401, 'You are signed out. Sign in to check your domain.');
  const parsed = bodySchema.safeParse(parseJson(await readSmallBody(request, MAX_BODY_BYTES)));
  if (!parsed.success) return refuse(400, 'That portfolio is not valid.');
  if (!CAN_CONNECT_DOMAINS) return refuse(409, 'Own domains are not open yet.');

  const overuse = await limitAction('checkDomain', user.id);
  if (overuse) return refuse(429, overuse.error.message);
  // The host allows us about a hundred questions a minute, for everybody together.
  if (!(await checkRateLimit('checkDomainAll', EVERYONE)).isAllowed) {
    return refuse(429, 'Many domains are being checked right now. Yours is looked at again in a moment.');
  }

  const state = await checkDomain({ userId: user.id, portfolioId: parsed.data.portfolioId });
  return state ? answer(state) : refuse(404, 'This portfolio has no domain of its own.');
}
