import type { ReportReason } from '@folix/schema';
import { eq, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { sessions, users } from '../schema/auth';
import { portfolios } from '../schema/portfolios';
import { type AdminActor, writeAudit } from './admin-audit';
import type { Executor } from './slugs';

/**
 * Banning an account. The ban is one fact on the account, and everything else asks for it: signing in, the
 * public pages, messages and publishing. Nothing is copied to the pages, so nothing can be forgotten when
 * a ban is lifted.
 */

/** For a query that has `portfolios` in it: only pages whose owner is not banned. */
export function ownerIsNotBanned() {
  return sql`not exists (
    select 1 from ${users} where ${users.id} = ${portfolios.userId} and ${users.bannedAt} is not null
  )`;
}

export type Ban = { at: Date; reason: ReportReason };

export async function findBan(db: Executor, userId: string): Promise<Ban | null> {
  const [row] = await db
    .select({ at: users.bannedAt, reason: users.banReason })
    .from(users)
    .where(eq(users.id, userId));
  return row?.at && row.reason ? { at: row.at, reason: row.reason } : null;
}

/** Ends every session of an account. */
export async function endSessions(db: Executor, userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

type PageToRefresh = { portfolioId: string; slug: string | null };
export type BanResult =
  { ok: true; hasChanged: boolean; pages: PageToRefresh[] } | { ok: false; reason: 'notFound' | 'isAdmin' };

/**
 * Bans an account, or lifts its ban with `reason: null`. A ban signs the person out everywhere. Returns the
 * pages to refresh. An admin cannot be banned: the role has to be taken away first, with a command that
 * needs the database.
 */
export async function setBan(
  db: Database,
  userId: string,
  reason: ReportReason | null,
  by: AdminActor,
): Promise<BanResult> {
  return db.transaction(async (tx) => {
    // `for update` also holds back a session that is being made: it refers to this row. It is there
    // when the ban is done, and `afterSessionCreated` in the app finds the ban and removes it.
    const [user] = await tx
      .select({ role: users.role, bannedAt: users.bannedAt, banReason: users.banReason })
      .from(users)
      .where(eq(users.id, userId))
      .for('update');
    if (!user) return { ok: false, reason: 'notFound' } as const;
    if (reason !== null && user.role === 'admin') return { ok: false, reason: 'isAdmin' } as const;

    const pages = await tx
      .select({ portfolioId: portfolios.id, slug: portfolios.slug })
      .from(portfolios)
      .where(eq(portfolios.userId, userId));
    if (reason !== null) await endSessions(tx, userId);
    if (user.banReason === reason) return { ok: true, hasChanged: false, pages } as const;

    await tx
      .update(users)
      .set({ bannedAt: reason === null ? null : (user.bannedAt ?? sql`now()`), banReason: reason })
      .where(eq(users.id, userId));
    await writeAudit(tx, by, {
      action: reason === null ? 'userUnbanned' : 'userBanned',
      target: userId,
      userId,
      reason,
    });
    return { ok: true, hasChanged: true, pages } as const;
  });
}
