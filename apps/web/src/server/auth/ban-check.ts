import 'server-only';

import { endSessions, findBan } from '@folix/db';
import { APIError } from 'better-auth/api';

import { getBannedRoute } from '@/config/routes';
import { env } from '@/env';
import { db } from '@/server/db';

/** What we use of the request the sign-in library is answering. */
type AuthRequest = { redirect: (url: string) => Error } | null;

async function refuseIfBanned(userId: string, context: AuthRequest, hasSession: boolean): Promise<void> {
  const ban = await findBan(db, userId);
  if (!ban) return;
  if (hasSession) await endSessions(db, userId);
  // Both ways in end with the browser opening an address of ours, so it can be sent on to an explanation.
  if (context) throw context.redirect(`${env.NEXT_PUBLIC_APP_URL}${getBannedRoute(ban.reason)}`);
  throw new APIError('FORBIDDEN', { message: 'This account is banned.' });
}

/**
 * Keeps a banned account out. Every way of signing in makes a session, so this is the one place to stop
 * it. Asked again once the session is there: a ban that arrived in between would have missed it.
 */
export const banChecks = {
  before: (session: { userId: string }, context: AuthRequest) =>
    refuseIfBanned(session.userId, context, false),
  after: (session: { userId: string }, context: AuthRequest) => refuseIfBanned(session.userId, context, true),
};
