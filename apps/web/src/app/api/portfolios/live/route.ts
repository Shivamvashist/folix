import { z } from 'zod';

import type { ActionErrorCode } from '@/lib/action-result';
import { getCurrentUser } from '@/server/auth/session';
import { updateLivePage } from '@/server/portfolio/update-live-page';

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
};

function errorResponse(code: ActionErrorCode, message: string): Response {
  const status = STATUS[code] ?? 409;
  return Response.json({ error: { code, message } }, { status, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Updates a live page from its draft. A route and not an action, because the browser has to be able to
 * send it while the editor is closing, and because actions run one at a time and would hold up saving.
 */
export async function POST(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return errorResponse('unauthenticated', 'You are signed out. Sign in to update your page.');

  const raw: unknown = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) return errorResponse('validation', 'That page is not valid.');

  const result = await updateLivePage({ userId: user.id, ...parsed.data });
  if (!result.ok) return errorResponse(result.error.code, result.error.message);
  return Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } });
}
