'use server';

import { deleteAccount, findUserRole, listHeldHostnames } from '@folix/db';
import { SLUG_HOLD_DAYS } from '@folix/schema';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { z } from 'zod';

import { DELETE_ACCOUNT_WORD } from '@/config/account';
import { ROUTES } from '@/config/routes';
import { type ActionResult, fail, ok } from '@/lib/action-result';
import { releaseDomain } from '@/server/addresses/release-domain';
import { auth } from '@/server/auth/auth';
import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { expireHost, refreshPublicPages } from '@/server/portfolio/public-cache';

const inputSchema = z.strictObject({
  /** The account on screen. Only the session decides what is deleted. */
  accountId: z.string().min(1).max(100),
  confirmation: z
    .string()
    .max(50)
    .transform((value) => value.trim().toLowerCase())
    .pipe(z.literal(DELETE_ACCOUNT_WORD)),
});

/**
 * Deletes the signed-in account and everything in it, takes its pages offline and signs out
 * everywhere. This cannot be undone.
 *
 * Safe to send twice. When the first reply is lost, the retry arrives signed out: if the account
 * it names is gone, that is success, and the person is told so, not sent to a bare sign-in page.
 */
export async function deleteAccountAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', `Type "${DELETE_ACCOUNT_WORD}" to confirm.`);
  if (!user) {
    const isGone = (await findUserRole(db, parsed.data.accountId)) === null;
    if (isGone) return ok();
    redirect(ROUTES.login);
  }
  // Signed in as someone else in another tab since this page was opened.
  if (user.id !== parsed.data.accountId) {
    return fail('conflict', 'You are signed in to a different account now. Reload this page first.');
  }

  const hostnames = await listHeldHostnames(db, user.id);
  const pages = await deleteAccount(db, user.id, SLUG_HOLD_DAYS);
  for (const page of pages ?? []) refreshPublicPages(page.portfolioId, [page.slug]);
  for (const hostname of hostnames) {
    expireHost(hostname);
    after(() => releaseDomain(hostname));
  }

  try {
    // The session is gone from the database. This clears its cookie from the browser.
    await auth.api.signOut({ headers: await headers() });
  } catch (error) {
    // Harmless: a cookie for a session that no longer exists signs nobody in.
    console.error('[account] could not clear the cookie after deletion', error);
  }
  return ok();
}
