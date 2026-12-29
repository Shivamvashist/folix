import { and, isNull, lte, ne, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { sessions, verifications } from '../schema/auth';
import { messages } from '../schema/engagement';
import { rateLimits } from '../schema/rate-limits';
import { slugHistory } from '../schema/slug-history';

export type CleanupResult = {
  sessions: number;
  signInLinks: number;
  rateLimits: number;
  addressHolds: number;
  senderHashes: number;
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
  return {
    sessions: ended.rowCount ?? 0,
    signInLinks: links.rowCount ?? 0,
    rateLimits: counts.rowCount ?? 0,
    addressHolds: holds.rowCount ?? 0,
    senderHashes: senders.rowCount ?? 0,
  };
}
