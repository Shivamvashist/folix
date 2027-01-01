import 'server-only';

import type { ActionErrorCode } from '@/lib/action-result';
import { type CurrentUser, getCurrentUser } from '@/server/auth/session';
import { limitAction } from '@/server/rate-limit/limit-action';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

function toError(status: number, code: ActionErrorCode, message: string): Response {
  return Response.json({ error: { code, message } }, { status, headers: NO_STORE });
}

/**
 * Answers the app's own reads (`/api/app/...`): signed in, counted, and never kept by anything on the
 * way. `read` gets the account and returns what is theirs, or null when it is not there.
 */
export async function answerAppRead<TData>(
  read: (user: CurrentUser) => Promise<TData | null>,
): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) return toError(401, 'unauthenticated', 'You are signed out. Sign in to go on.');
  const overuse = await limitAction('appRead', user.id);
  if (overuse) return toError(429, overuse.error.code, overuse.error.message);
  const data = await read(user);
  if (data === null) return toError(404, 'notFound', 'That is not there any more.');
  return Response.json(data, { headers: NO_STORE });
}
