import 'server-only';

import {
  type AdminActor,
  countPremiumAccounts,
  findUserRecord,
  getPremiumInterest,
  listWantedPasses,
} from '@folix/db';
import type { PassId } from '@folix/schema';

import { AdminError } from '@/server/admin/admin-error';
import { db } from '@/server/db';
import { startPass, stopPasses } from '@/server/premium/passes';

const DAY_MS = 24 * 60 * 60 * 1000;
const WANTED_LIMIT = 200;

/** Which premium features people met, where, and who wants a pass. */
export async function getPremiumAnswer(days: number, now: Date) {
  const since = new Date(now.getTime() - days * DAY_MS);
  const [activePasses, interest, wanted] = await Promise.all([
    countPremiumAccounts(db),
    getPremiumInterest(db, since),
    listWantedPasses(db, WANTED_LIMIT),
  ]);
  return {
    since: since.toISOString(),
    activePasses,
    interest,
    wanted: wanted.map((row) => ({ ...row, at: row.at.toISOString() })),
  };
}

type PassChange = { status: 'given'; pass: PassId; reference: string } | { status: 'ended' };

/** Gives an account a pass, or ends what it has. Sent twice, it happens once. */
export async function setUserPass(userId: string, change: PassChange, by: AdminActor) {
  const missing = () => new AdminError('notFound', 'There is no account with that id.');
  if (change.status === 'ended') {
    if (!(await findUserRecord(db, userId))) throw missing();
    return { changed: await stopPasses(userId, by) };
  }
  const reference = `gift:${change.reference}`;
  const given = await startPass({ userId, pass: change.pass, source: 'gift', reference, by });
  if (!given) throw missing();
  return { changed: given.isNew };
}
