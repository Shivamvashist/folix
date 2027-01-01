import type { PortfolioContent, TemplateId, Theme } from '@folix/schema';
import { and, count, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../client';
import { users } from '../schema/auth';
import { customDomains } from '../schema/custom-domains';
import { type PortfolioRow, portfolios } from '../schema/portfolios';
import { slugHistory } from '../schema/slug-history';
import { liveHostname } from './domains';
import { daysFromNow } from './slugs';

/**
 * Storage for portfolios. No business rules here beyond what must be atomic.
 * Every function that takes a `userId` filters by it, so a caller can never read or change
 * another user's portfolio. The caller resolves `userId` from the session.
 */

/** The fields the dashboard lists. Content is left out: it is large and not shown there. */
export type PortfolioSummary = Pick<
  PortfolioRow,
  'id' | 'slug' | 'templateId' | 'status' | 'publishedAt' | 'updatedAt'
> & {
  name: string;
  role: string;
  /** The page is live, and its draft has moved on since. */
  hasUnpublishedChanges: boolean;
  /** Wanted at a subdomain of ours too. Whether it works depends on a pass. */
  usesSubdomain: boolean;
  /** The owner's own domain, once it is live. Whether it works depends on a pass. */
  ownHostname: string | null;
};

/**
 * A live page whose draft is no longer what visitors see. The times are checked first: they settle it
 * for most rows, and a snapshot from before a change of the content's shape is not a change.
 */
export function isBehindDraft() {
  return sql<boolean>`(${portfolios.status} = 'published'
    and ${portfolios.updatedAt} > ${portfolios.publishedAt}
    and ${portfolios.publishedSnapshot} is distinct from jsonb_build_object(
      'content', ${portfolios.draftContent},
      'templateId', ${portfolios.templateId},
      'theme', ${portfolios.theme}
    ))`;
}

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
      hasUnpublishedChanges: isBehindDraft(),
      usesSubdomain: portfolios.usesSubdomain,
      ownHostname: liveHostname,
    })
    .from(portfolios)
    .leftJoin(customDomains, eq(customDomains.portfolioId, portfolios.id))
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

/** `updatedAt` as a JavaScript Date carries it: to the millisecond. */
export function isVersion(updatedAt: Date) {
  return sql`date_trunc('milliseconds', ${portfolios.updatedAt}) = ${updatedAt.toISOString()}::timestamptz`;
}

/**
 * Saves the draft only if nothing else saved since `baseUpdatedAt`. The same save arriving twice
 * (a retry after the reply was lost) succeeds: what is stored is already what was sent.
 */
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
        isVersion(input.baseUpdatedAt),
      ),
    )
    .returning({ updatedAt: portfolios.updatedAt });
  if (saved) return { ok: true, updatedAt: saved.updatedAt };

  const [stored] = await db
    .select({
      updatedAt: portfolios.updatedAt,
      isSame: sql<boolean>`${portfolios.templateId} = ${input.templateId}
        and ${portfolios.theme} = ${JSON.stringify(input.theme)}::jsonb
        and ${portfolios.draftContent} = ${JSON.stringify(input.content)}::jsonb`,
    })
    .from(portfolios)
    .where(and(eq(portfolios.id, input.portfolioId), eq(portfolios.userId, input.userId)));
  if (!stored) return { ok: false, reason: 'notFound' };
  return stored.isSame ? { ok: true, updatedAt: stored.updatedAt } : { ok: false, reason: 'stale' };
}

/**
 * Deletes a portfolio. Its address, if it had one, is held for `holdDays` so nobody can take
 * it over straight away and pose as the owner.
 *
 * A page an admin took down stays: deleting it would end the block on publishing. Deleting the
 * whole account still removes it.
 */
export async function deletePortfolio(
  db: Database,
  userId: string,
  portfolioId: string,
  holdDays: number,
): Promise<{ ok: true; slug: string | null } | { ok: false; reason: 'notFound' | 'takenDown' }> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ slug: portfolios.slug, status: portfolios.status })
      .from(portfolios)
      .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
      .for('update');
    if (!row) return { ok: false, reason: 'notFound' } as const;
    if (row.status === 'takenDown') return { ok: false, reason: 'takenDown' } as const;
    if (row.slug) {
      await tx
        .insert(slugHistory)
        .values({ slug: row.slug, portfolioId, userId, holdUntil: daysFromNow(holdDays) });
    }
    await tx.delete(portfolios).where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)));
    return { ok: true, slug: row.slug } as const;
  });
}
