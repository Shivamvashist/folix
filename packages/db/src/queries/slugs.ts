import { and, count, desc, eq, gt, gte, isNotNull, isNull, ne, or, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { portfolios } from '../schema/portfolios';
import { slugHistory } from '../schema/slug-history';
import { ownerIsNotBanned } from './bans';

/**
 * Address history: who holds an address, the 30-day hold on released addresses, the change
 * count, and redirects from an old address. Functions accept a transaction too, so publishing
 * can check and claim in one.
 */

/** A database or an open transaction. */
export type Executor = Database | Parameters<Parameters<Database['transaction']>[0]>[0];

export type SlugHolder = 'free' | 'self' | 'other' | 'held';

/** A time `days` from now (positive) or ago (negative), computed by the database clock. */
export function daysFromNow(days: number) {
  return sql<Date>`now() + (${days}::int * interval '1 day')`;
}

/**
 * Whether an address is on hold for someone other than this portfolio. A portfolio can take
 * back its own released address; another portfolio, even the same owner's, cannot.
 */
export async function isSlugHeld(db: Executor, slug: string, portfolioId: string | null): Promise<boolean> {
  const [row] = await db
    .select({ id: slugHistory.id })
    .from(slugHistory)
    .where(
      and(
        eq(slugHistory.slug, slug),
        gt(slugHistory.holdUntil, sql`now()`),
        portfolioId
          ? or(isNull(slugHistory.portfolioId), ne(slugHistory.portfolioId, portfolioId))
          : undefined,
      ),
    )
    .limit(1);
  return Boolean(row);
}

/**
 * Who holds an address: nobody, this portfolio, another portfolio, or a hold after someone
 * released it. Answers the live check in the publish panel. At publish time the transaction
 * and the unique constraint decide.
 */
export async function getSlugHolder(db: Executor, slug: string, portfolioId: string): Promise<SlugHolder> {
  const [owner] = await db
    .select({ id: portfolios.id })
    .from(portfolios)
    .where(eq(portfolios.slug, slug))
    .limit(1);
  if (owner) return owner.id === portfolioId ? 'self' : 'other';
  return (await isSlugHeld(db, slug, portfolioId)) ? 'held' : 'free';
}

/** How many addresses this user has released in the last `windowDays`, for the change limit. */
export async function countSlugChanges(db: Executor, userId: string, windowDays: number): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(slugHistory)
    .where(and(eq(slugHistory.userId, userId), gte(slugHistory.releasedAt, daysFromNow(-windowDays))));
  return row?.total ?? 0;
}

/**
 * Where an old address should send visitors: the current address of the portfolio that
 * released it, while the hold lasts and that portfolio is published. Null otherwise.
 */
export async function findSlugRedirect(
  db: Executor,
  slug: string,
): Promise<{ portfolioId: string; slug: string } | null> {
  const [row] = await db
    .select({ portfolioId: portfolios.id, slug: portfolios.slug })
    .from(slugHistory)
    .innerJoin(portfolios, eq(portfolios.id, slugHistory.portfolioId))
    .where(
      and(
        eq(slugHistory.slug, slug),
        gt(slugHistory.holdUntil, sql`now()`),
        eq(portfolios.status, 'published'),
        isNotNull(portfolios.slug),
        ne(portfolios.slug, slug),
        ownerIsNotBanned(),
      ),
    )
    .orderBy(desc(slugHistory.releasedAt))
    .limit(1);
  return row?.slug ? { portfolioId: row.portfolioId, slug: row.slug } : null;
}
