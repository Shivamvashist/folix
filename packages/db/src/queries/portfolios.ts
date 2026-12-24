import type { PortfolioContent, TemplateId, Theme } from '@folix/schema';
import { and, count, desc, eq, gt, ne, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { users } from '../schema/auth';
import { type PortfolioRow, portfolios, type PublishedSnapshot } from '../schema/portfolios';
import { slugHistory } from '../schema/slug-history';
import { countSlugChanges, daysFromNow, isSlugHeld } from './slugs';

/**
 * Storage for portfolios. No business rules here beyond what must be atomic.
 * Every function that takes a `userId` filters by it, so a caller can never read or change
 * another user's portfolio. The caller resolves `userId` from the session.
 */

/** Postgres error code for a unique constraint violation. */
const UNIQUE_VIOLATION = '23505';

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  if ('code' in error && error.code === UNIQUE_VIOLATION) return true;
  // Drizzle wraps driver errors and keeps the original as `cause`.
  return 'cause' in error && isUniqueViolation(error.cause);
}

/** The fields the dashboard lists. Content is left out: it is large and not shown there. */
export type PortfolioSummary = Pick<
  PortfolioRow,
  'id' | 'slug' | 'templateId' | 'status' | 'publishedAt' | 'updatedAt'
> & { name: string; role: string };

export async function listPortfoliosByUser(db: Database, userId: string): Promise<PortfolioSummary[]> {
  return db
    .select({
      id: portfolios.id,
      slug: portfolios.slug,
      templateId: portfolios.templateId,
      status: portfolios.status,
      publishedAt: portfolios.publishedAt,
      updatedAt: portfolios.updatedAt,
      name: sql<string>`${portfolios.draftContent} -> 'basics' ->> 'name'`,
      role: sql<string>`${portfolios.draftContent} -> 'basics' ->> 'role'`,
    })
    .from(portfolios)
    .where(eq(portfolios.userId, userId))
    .orderBy(desc(portfolios.createdAt))
    .limit(10);
}

export type PortfolioDraft = Pick<PortfolioRow, 'id' | 'updatedAt' | 'draftContent'>;

/** The user's portfolios with their draft content, most recently edited first. */
export async function listPortfolioDraftsByUser(db: Database, userId: string): Promise<PortfolioDraft[]> {
  return db
    .select({
      id: portfolios.id,
      updatedAt: portfolios.updatedAt,
      draftContent: portfolios.draftContent,
    })
    .from(portfolios)
    .where(eq(portfolios.userId, userId))
    .orderBy(desc(portfolios.updatedAt))
    .limit(10);
}

export async function findPortfolioForUser(
  db: Database,
  userId: string,
  portfolioId: string,
): Promise<PortfolioRow | null> {
  const [row] = await db
    .select()
    .from(portfolios)
    .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
    .limit(1);
  return row ?? null;
}

type CreatePortfolioInput = {
  /** The new portfolio's id, made by the caller so that a repeated request is recognised. */
  portfolioId: string;
  userId: string;
  maxPerUser: number;
  templateId: TemplateId;
  theme: Theme;
  content: PortfolioContent;
};

/**
 * Creates a portfolio unless the user already has `maxPerUser`. The user row is locked for
 * the length of the transaction, so two requests at once cannot both pass the count.
 *
 * The same request arriving twice (a retry after the reply was lost) creates one portfolio:
 * the second finds the first by its id and reports success, even at the limit.
 */
export async function createPortfolioWithinLimit(
  db: Database,
  input: CreatePortfolioInput,
): Promise<{ ok: true; portfolioId: string } | { ok: false; reason: 'limitReached' }> {
  return db.transaction(async (tx) => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).for('update');

    const [created] = await tx
      .select({ id: portfolios.id })
      .from(portfolios)
      .where(and(eq(portfolios.id, input.portfolioId), eq(portfolios.userId, input.userId)));
    if (created) return { ok: true, portfolioId: created.id };

    const [existing] = await tx
      .select({ total: count() })
      .from(portfolios)
      .where(eq(portfolios.userId, input.userId));
    if ((existing?.total ?? 0) >= input.maxPerUser) return { ok: false, reason: 'limitReached' };

    await tx.insert(portfolios).values({
      id: input.portfolioId,
      userId: input.userId,
      templateId: input.templateId,
      theme: input.theme,
      draftContent: input.content,
    });
    return { ok: true, portfolioId: input.portfolioId };
  });
}

type SaveDraftInput = {
  userId: string;
  portfolioId: string;
  /** The `updatedAt` the editor last saw. A mismatch means someone else saved in between. */
  baseUpdatedAt: Date;
  templateId: TemplateId;
  theme: Theme;
  content: PortfolioContent;
};

/** Saves the draft only if nothing else saved since `baseUpdatedAt`. */
export async function saveDraft(
  db: Database,
  input: SaveDraftInput,
): Promise<{ ok: true; updatedAt: Date } | { ok: false; reason: 'notFound' | 'stale' }> {
  const [saved] = await db
    .update(portfolios)
    .set({
      templateId: input.templateId,
      theme: input.theme,
      draftContent: input.content,
      updatedAt: sql`now()`,
    })
    .where(
      and(
        eq(portfolios.id, input.portfolioId),
        eq(portfolios.userId, input.userId),
        // Compare at millisecond precision: that is all a JavaScript Date carries.
        sql`date_trunc('milliseconds', ${portfolios.updatedAt}) = ${input.baseUpdatedAt.toISOString()}::timestamptz`,
      ),
    )
    .returning({ updatedAt: portfolios.updatedAt });
  if (saved) return { ok: true, updatedAt: saved.updatedAt };

  const exists = await findPortfolioForUser(db, input.userId, input.portfolioId);
  return { ok: false, reason: exists ? 'stale' : 'notFound' };
}

type PublishInput = {
  userId: string;
  portfolioId: string;
  slug: string;
  snapshot: PublishedSnapshot;
  /** How long a released address is held. */
  holdDays: number;
  /** How many address changes an account may make in `changeWindowDays`. */
  maxChanges: number;
  changeWindowDays: number;
};

export type PublishFailure = 'notFound' | 'takenDown' | 'slugTaken' | 'slugHeld' | 'changeLimit';

/**
 * Publishes: claims the address and stores the snapshot in one transaction.
 *
 * Changing to a new address releases the old one into `slug_history`, where it is held and
 * redirects for `holdDays`, and counts against the change limit. Taking back an address this
 * portfolio released ends its hold early (it still counts as a change). The user row is locked while counting, so two changes at
 * once cannot both pass the limit, and the unique constraint on `slug` still decides a race
 * between two portfolios for one free address.
 *
 * A page an admin took down cannot be published again until an admin allows it.
 */
export async function publishPortfolio(
  db: Database,
  input: PublishInput,
): Promise<
  | { ok: true; slug: string; publishedAt: Date; previousSlug: string | null }
  | { ok: false; reason: PublishFailure }
> {
  try {
    return await db.transaction(async (tx) => {
      const [current] = await tx
        .select({ slug: portfolios.slug, status: portfolios.status })
        .from(portfolios)
        .where(and(eq(portfolios.id, input.portfolioId), eq(portfolios.userId, input.userId)))
        .for('update');
      if (!current) return { ok: false as const, reason: 'notFound' as const };
      if (current.status === 'takenDown') return { ok: false as const, reason: 'takenDown' as const };

      if (current.slug !== input.slug) {
        if (await isSlugHeld(tx, input.slug, input.portfolioId)) {
          return { ok: false as const, reason: 'slugHeld' as const };
        }
        if (current.slug) {
          await tx.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).for('update');
          const changes = await countSlugChanges(tx, input.userId, input.changeWindowDays);
          if (changes >= input.maxChanges) return { ok: false as const, reason: 'changeLimit' as const };
          await tx.insert(slugHistory).values({
            slug: current.slug,
            portfolioId: input.portfolioId,
            userId: input.userId,
            holdUntil: daysFromNow(input.holdDays),
          });
        }
        // Taking back an address this portfolio released: its hold ends now. The row stays,
        // because it still counts as a change.
        await tx
          .update(slugHistory)
          .set({ holdUntil: sql`now()`, updatedAt: sql`now()` })
          .where(
            and(
              eq(slugHistory.slug, input.slug),
              eq(slugHistory.portfolioId, input.portfolioId),
              gt(slugHistory.holdUntil, sql`now()`),
            ),
          );
      }

      const [published] = await tx
        .update(portfolios)
        .set({
          slug: input.slug,
          publishedSnapshot: input.snapshot,
          status: 'published',
          publishedAt: sql`now()`,
        })
        .where(and(eq(portfolios.id, input.portfolioId), eq(portfolios.userId, input.userId)))
        .returning({ slug: portfolios.slug, publishedAt: portfolios.publishedAt });
      if (!published?.slug || !published.publishedAt)
        return { ok: false as const, reason: 'notFound' as const };
      return {
        ok: true as const,
        slug: published.slug,
        publishedAt: published.publishedAt,
        previousSlug: current.slug,
      };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: 'slugTaken' };
    throw error;
  }
}

/**
 * Takes the public page down at its owner's request. The slug stays with the portfolio. A page an
 * admin took down keeps that status, or unpublishing would be a way round the takedown.
 */
export async function unpublishPortfolio(
  db: Database,
  userId: string,
  portfolioId: string,
): Promise<{ slug: string | null } | null> {
  const [row] = await db
    .update(portfolios)
    .set({ status: 'unpublished', publishedSnapshot: null })
    .where(
      and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId), ne(portfolios.status, 'takenDown')),
    )
    .returning({ slug: portfolios.slug });
  return row ?? null;
}

/**
 * Deletes a portfolio. Its address, if it had one, is held for `holdDays` so nobody can take
 * it over straight away and pose as the owner.
 */
export async function deletePortfolio(
  db: Database,
  userId: string,
  portfolioId: string,
  holdDays: number,
): Promise<{ slug: string | null } | null> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ slug: portfolios.slug })
      .from(portfolios)
      .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
      .for('update');
    if (!row) return null;
    if (row.slug) {
      await tx
        .insert(slugHistory)
        .values({ slug: row.slug, portfolioId, userId, holdUntil: daysFromNow(holdDays) });
    }
    await tx.delete(portfolios).where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)));
    return { slug: row.slug };
  });
}

/** Hides the page from search engines, or shows it again. Returns the address to refresh. */
export async function setSearchHidden(
  db: Database,
  userId: string,
  portfolioId: string,
  isSearchHidden: boolean,
): Promise<{ slug: string | null } | null> {
  const [row] = await db
    .update(portfolios)
    .set({ isSearchHidden })
    .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
    .returning({ slug: portfolios.slug });
  return row ?? null;
}

/** The public read: only a published portfolio, and only its snapshot. */
export async function findPublishedBySlug(
  db: Database,
  slug: string,
): Promise<{
  id: string;
  snapshot: PublishedSnapshot;
  isSearchHidden: boolean;
  acceptsMessages: boolean;
  publishedAt: Date | null;
} | null> {
  const [row] = await db
    .select({
      id: portfolios.id,
      snapshot: portfolios.publishedSnapshot,
      isSearchHidden: portfolios.isSearchHidden,
      acceptsMessages: portfolios.acceptsMessages,
      publishedAt: portfolios.publishedAt,
    })
    .from(portfolios)
    .where(and(eq(portfolios.slug, slug), eq(portfolios.status, 'published')))
    .limit(1);
  if (!row?.snapshot) return null;
  return {
    id: row.id,
    snapshot: row.snapshot,
    isSearchHidden: row.isSearchHidden,
    acceptsMessages: row.acceptsMessages,
    publishedAt: row.publishedAt,
  };
}

/** Slugs of every published, search-visible portfolio, for the sitemap. */
export async function listPublishedSlugs(
  db: Database,
): Promise<{ slug: string; publishedAt: Date | null }[]> {
  const rows = await db
    .select({ slug: portfolios.slug, publishedAt: portfolios.publishedAt })
    .from(portfolios)
    .where(and(eq(portfolios.status, 'published'), eq(portfolios.isSearchHidden, false)))
    .limit(5000);
  return rows.flatMap((row) => (row.slug ? [{ slug: row.slug, publishedAt: row.publishedAt }] : []));
}
