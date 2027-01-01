import { and, isNull, lte, ne, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { premiumEvents } from '../schema/premium';
import { adminNonces } from '../schema/admin';
import { sessions, verifications } from '../schema/auth';
import { messages } from '../schema/engagement';
import { rateLimits } from '../schema/rate-limits';
import { slugHistory } from '../schema/slug-history';
import { userDays } from '../schema/usage';

export type CleanupResult = {
  sessions: number;
  signInLinks: number;
  rateLimits: number;
  addressHolds: number;
  senderHashes: number;
  signedRequests: number;
  userDays: number;
  premiumEvents: number;
};

/**
 * Removes what has run out and serves nobody: ended sessions, sign-in links that were never used,
 * old counts, and address holds of deleted accounts. The code that stands for a message's sender
 * goes after a day, because the limits it serves look back an hour. Safe to run at any time and
 * more than once.
 */
export async function cleanUpExpired(db: Database): Promise<CleanupResult> {
  const now = sql`now()`;
  const ended = await db.delete(sessions).where(lte(sessions.expiresAt, now));
  const links = await db.delete(verifications).where(lte(verifications.expiresAt, now));
  const counts = await db.delete(rateLimits).where(lte(rateLimits.resetAt, now));
  // Holds with an owner stay: they count towards how often that account changed its address.
  const holds = await db
    .delete(slugHistory)
    .where(and(isNull(slugHistory.userId), lte(slugHistory.holdUntil, now)));
  const senders = await db
    .update(messages)
    .set({ senderHash: '' })
    .where(and(ne(messages.senderHash, ''), lte(messages.createdAt, sql`now() - interval '1 day'`)));
  const nonces = await db.delete(adminNonces).where(lte(adminNonces.expiresAt, now));
  // 13 months: enough to compare a month with the same one a year ago.
  const days = await db.delete(userDays).where(lte(userDays.day, sql`(now() - interval '13 months')::date`));
  const interest = await db
    .delete(premiumEvents)
    .where(lte(premiumEvents.at, sql`now() - interval '13 months'`));
  return {
    sessions: ended.rowCount ?? 0,
    signInLinks: links.rowCount ?? 0,
    rateLimits: counts.rowCount ?? 0,
    addressHolds: holds.rowCount ?? 0,
    senderHashes: senders.rowCount ?? 0,
    signedRequests: nonces.rowCount ?? 0,
    userDays: days.rowCount ?? 0,
    premiumEvents: interest.rowCount ?? 0,
  };
}
