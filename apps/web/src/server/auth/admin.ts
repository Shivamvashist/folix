import 'server-only';

import { findUserRole } from '@folix/db';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import { type CurrentUser, requireUser } from '@/server/auth/session';
import { db } from '@/server/db';

/**
 * The signed-in user if they are an admin, otherwise null. The role is read from the database on
 * each request, never from the session, so taking it away works at once.
 */
export const findAdmin = cache(async (): Promise<CurrentUser | null> => {
  const user = await requireUser();
  return (await findUserRole(db, user.id)) === 'admin' ? user : null;
});

/** For admin pages and data. Everyone else gets "not found", which does not say the page exists. */
export async function requireAdmin(): Promise<CurrentUser> {
  const admin = await findAdmin();
  if (!admin) notFound();
  return admin;
}
