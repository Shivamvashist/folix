import 'server-only';

import { findPremiumEnd } from '@folix/db';
import { getLimits, type PremiumLimits } from '@folix/schema';
import { cache } from 'react';

import { type Access, getDaysLeft, toAccess } from '@/lib/premium';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';

type MyAccess = Access & { daysLeft: number | null; limits: PremiumLimits };

/**
 * The one answer to "may this account do that". Everything premium asks here, on the server, whatever the
 * browser has shown. Read once per request.
 */
export const getAccess = cache(async (userId: string): Promise<MyAccess> => {
  const end = await findPremiumEnd(db, userId);
  const now = new Date();
  const access = toAccess(end, now);
  return {
    ...access,
    daysLeft: getDaysLeft(access, now.getTime()),
    limits: getLimits(access.isPremium),
  };
});

/** The same for whoever is signed in. */
export async function getMyAccess() {
  const user = await requireUser();
  return getAccess(user.id);
}
