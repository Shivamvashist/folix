'use server';

import { headers } from 'next/headers';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { auth } from '@/server/auth/auth';
import { requireUser } from '@/server/auth/session';

/** Ends every session of the account but this one. They stop working at once. */
export async function signOutOthersAction(): Promise<ActionResult> {
  await requireUser();
  try {
    await auth.api.revokeOtherSessions({ headers: await headers() });
    return ok();
  } catch (error) {
    console.error('[account] could not end other sessions', error);
    return fail('internal', 'We could not sign the other devices out. Please try again.');
  }
}
