import { z } from 'zod';

import type { ActionErrorCode } from '@/lib/action-result';
import { getCurrentUser } from '@/server/auth/session';
import { isFromOwnPage, readSmallBody } from '@/server/http/request-guard';
import { updateLivePage } from '@/server/portfolio/update-live-page';
import { limitAction } from '@/server/rate-limit/limit-action';

const bodySchema = z.strictObject({
  portfolioId: z.uuid(),
  isAutomatic: z.boolean(),
  baseUpdatedAt: z.iso.datetime().optional(),
});

const STATUS: Partial<Record<ActionErrorCode, number>> = {
  unauthenticated: 401,
  forbidden: 403,
  notFound: 404,
  validation: 400,
  premiumNeeded: 402,
  rateLimited: 429,
};

const MAX_BODY_BYTES = 1_000;

function errorResponse(code: ActionErrorCode, message: string): Response {
  const status = STATUS[code] ?? 409;
  return Response.json({ error: { code, message } }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function parseJson(text: string | null): unknown {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return null;
  }
}

/**
 * Updates a live page from its draft. A route and not an action, because the browser has to be able to
 * send it while the editor is closing, and because actions run one at a time and would hold up saving.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isFromOwnPage(request)) return errorResponse('forbidden', 'Update your page from the editor.');
  const user = await getCurrentUser();
  if (!user) return errorResponse('unauthenticated', 'You are signed out. Sign in to update your page.');

  const parsed = bodySchema.safeParse(parseJson(await readSmallBody(request, MAX_BODY_BYTES)));
  if (!parsed.success) return errorResponse('validation', 'That page is not valid.');

  const overuse = await limitAction('publish', user.id);
  if (overuse) return errorResponse(overuse.error.code, overuse.error.message);

  const result = await updateLivePage({ userId: user.id, ...parsed.data });
  if (!result.ok) return errorResponse(result.error.code, result.error.message);
  return Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } });
}
