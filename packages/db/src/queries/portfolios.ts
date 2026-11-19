import type { PortfolioContent, TemplateId, Theme } from '@folix/schema';
import { and, count, desc, eq, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { users } from '../schema/auth';
import { type PortfolioRow, portfolios, type PublishedSnapshot } from '../schema/portfolios';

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
  userId: string;
  maxPerUser: number;
  templateId: TemplateId;
  theme: Theme;
  content: PortfolioContent;
};

/**
 * Creates a portfolio unless the user already has `maxPerUser`. The user row is locked for
 * the length of the transaction, so two requests at once cannot both pass the count.
 */
export async function createPortfolioWithinLimit(
  db: Database,
  input: CreatePortfolioInput,
): Promise<{ ok: true; portfolioId: string } | { ok: false; reason: 'limitReached' }> {
  return db.transaction(async (tx) => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).for('update');

    const [existing] = await tx
      .select({ total: count() })
      .from(portfolios)
      .where(eq(portfolios.userId, input.userId));
    if ((existing?.total ?? 0) >= input.maxPerUser) return { ok: false, reason: 'limitReached' };

    const [created] = await tx
      .insert(portfolios)
      .values({
        userId: input.userId,
        templateId: input.templateId,
        theme: input.theme,
        draftContent: input.content,
      })
      .returning({ id: portfolios.id });
    if (!created) throw new Error('Portfolio insert returned no row.');
    return { ok: true, portfolioId: created.id };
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
};

/**
 * Publishes: claims the slug and stores the snapshot in one statement. The unique constraint
 * on `slug` is what stops two portfolios claiming the same address at once.
 */
export async function publishPortfolio(
  db: Database,
  input: PublishInput,
): Promise<
  | { ok: true; slug: string; publishedAt: Date; previousSlug: string | null }
  | { ok: false; reason: 'notFound' | 'slugTaken' }
> {
  const current = await findPortfolioForUser(db, input.userId, input.portfolioId);
  if (!current) return { ok: false, reason: 'notFound' };

  try {
    const [published] = await db
      .update(portfolios)
      .set({
        slug: input.slug,
        publishedSnapshot: input.snapshot,
        status: 'published',
        publishedAt: sql`now()`,
      })
      .where(and(eq(portfolios.id, input.portfolioId), eq(portfolios.userId, input.userId)))
      .returning({ slug: portfolios.slug, publishedAt: portfolios.publishedAt });
    if (!published?.slug || !published.publishedAt) return { ok: false, reason: 'notFound' };
    return {
      ok: true,
      slug: published.slug,
      publishedAt: published.publishedAt,
      previousSlug: current.slug,
    };
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, reason: 'slugTaken' };
    throw error;
  }
}

/** Takes the public page down. The slug stays with the portfolio. */
export async function unpublishPortfolio(
  db: Database,
  userId: string,
  portfolioId: string,
): Promise<{ slug: string | null } | null> {
  const [row] = await db
    .update(portfolios)
    .set({ status: 'unpublished', publishedSnapshot: null })
    .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
    .returning({ slug: portfolios.slug });
  return row ?? null;
}

export async function deletePortfolio(
  db: Database,
  userId: string,
  portfolioId: string,
): Promise<{ slug: string | null } | null> {
  const [row] = await db
    .delete(portfolios)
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
  publishedAt: Date | null;
} | null> {
  const [row] = await db
    .select({
      id: portfolios.id,
      snapshot: portfolios.publishedSnapshot,
      isSearchHidden: portfolios.isSearchHidden,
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

/**
 * Who holds an address: nobody, this portfolio, or someone else. Answers the live check in the
 * publish panel. The unique constraint is still what decides a race at publish time.
 */
export async function getSlugHolder(
  db: Database,
  slug: string,
  portfolioId: string,
): Promise<'free' | 'self' | 'other'> {
  const [row] = await db
    .select({ id: portfolios.id })
    .from(portfolios)
    .where(eq(portfolios.slug, slug))
    .limit(1);
  if (!row) return 'free';
  return row.id === portfolioId ? 'self' : 'other';
}
