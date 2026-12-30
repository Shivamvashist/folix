import 'server-only';

import { countActiveSessions } from '@folix/db';
import type { Route } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { ROUTES } from '@/config/routes';
import { auth } from '@/server/auth/auth';
import { db } from '@/server/db';

/** The narrow user shape the rest of the app sees. Never pass the raw session around. */
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

/**
 * Reads the session for this request. Wrapped in `cache` so a page, its layout and its
 * data functions share one lookup per request.
 *
 * It never extends the session: a page cannot set the new cookie while it renders, so the database
 * would move on without the browser, and the person would be signed out in the middle of using the
 * app. `KeepSignedIn` does it from the browser instead.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableRefresh: true },
  });
  if (!session || session.user.bannedAt) return null;
  const { id, name, email, image } = session.user;
  return { id, name, email, image: image ?? null };
});

/**
 * The authorisation check. Call it at the top of every signed-in page, server action,
 * route handler and data function: a layout check alone does not protect its children.
 *
 * A page passes its own address as `returnTo`, so signing in again leads back to it.
 */
export async function requireUser(returnTo?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect((returnTo ? `${ROUTES.login}?next=${encodeURIComponent(returnTo)}` : ROUTES.login) as Route);
  }
  return user;
}

/** On how many other browsers and devices the signed-in user is signed in. */
export async function countMyOtherSessions(): Promise<number> {
  const user = await requireUser();
  return Math.max(0, (await countActiveSessions(db, user.id)) - 1);
}
