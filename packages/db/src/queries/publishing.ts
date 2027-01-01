import { and, desc, eq, gt, gte, lte, ne, sql } from 'drizzle-orm';
import type { Database } from '../client';
import { users } from '../schema/auth';
import { customDomains } from '../schema/custom-domains';
import { portfolios, type PublishedSnapshot } from '../schema/portfolios';
import { slugHistory } from '../schema/slug-history';
import { findBan, ownerIsNotBanned } from './bans';
import { liveHostname } from './domains';
import { countSlugChanges, daysFromNow, isSlugHeld } from './slugs';
import { isBehindDraft, isVersion } from './portfolios';
import { ownerPremiumEnd } from './premium';

/**
 * What makes a portfolio public and what the public reads. Every function that takes a `userId`
 * filters by it, as in `portfolios.ts`.
 */

/** Postgres error code for a unique constraint violation. */
const UNIQUE_VIOLATION = '23505';

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  if ('code' in error && error.code === UNIQUE_VIOLATION) return true;
  // Drizzle wraps driver errors and keeps the original as `cause`.
  return 'cause' in error && isUniqueViolation(error.cause);
}

/**
 * What a publish is for. An `update` brings a live page up to date and never makes one public: its owner
 * may have unpublished it, or moved it, since they asked. An `automatic` one also needs the setting on.
 */
export type PublishMode = 'publish' | 'update' | 'automatic';

type PublishInput = {
  mode?: PublishMode;
  userId: string;
  portfolioId: string;
  slug: string;
  snapshot: PublishedSnapshot;
  /** The version of the draft the snapshot was made from. */
  draftUpdatedAt: Date;
  /** How long a released address is held. */
  holdDays: number;
  /** How many address changes an account may make in `changeWindowDays`. */
  maxChanges: number;
  /** How many addresses an account may give up in the same window, by any means. */
  maxReleases: number;
  changeWindowDays: number;
};

export type PublishFailure =
  | 'notFound'
  | 'notLive'
  | 'autoOff'
  | 'takenDown'
  | 'accountBlocked'
  | 'banned'
  | 'stale'
  | 'slugTaken'
  | 'slugHeld'
  | 'changeLimit'
  | 'releaseLimit';

/** Whether an admin has taken down a page of this account and not ended that yet. */
export async function isPublishingBlocked(db: Pick<Database, 'select'>, userId: string): Promise<boolean> {
  const [page] = await db
    .select({ id: portfolios.id })
    .from(portfolios)
    .where(and(eq(portfolios.userId, userId), eq(portfolios.status, 'takenDown')))
    .limit(1);
  return page !== undefined;
}

/** Ends the publishing transaction and undoes it. */
class SlugHeldError extends Error {}

/**
 * Publishes: claims the address and stores the snapshot in one transaction.
 *
 * Changing to a new address releases the old one into `slug_history`, where it is held and
 * redirects for `holdDays`, and counts against the change limit. Taking back an address this
 * portfolio released ends its hold early (it still counts as a change). The user row is locked while
 * counting, so two changes at once cannot both pass the limit, and the unique constraint on `slug` still decides a race
 * between two portfolios for one free address.
 *
 * A page an admin took down cannot be published again until an admin allows it, and until then its
 * owner cannot publish anything else either: a copy would be a way round the takedown.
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
        .select({
          slug: portfolios.slug,
          status: portfolios.status,
          autoPublishes: portfolios.autoPublishes,
          isCurrent: sql<boolean>`${isVersion(input.draftUpdatedAt)}`,
        })
        .from(portfolios)
        .where(and(eq(portfolios.id, input.portfolioId), eq(portfolios.userId, input.userId)))
        .for('update');
      if (!current) return { ok: false as const, reason: 'notFound' as const };
      if (current.status === 'takenDown') return { ok: false as const, reason: 'takenDown' as const };
      // Their session has ended, but a request may have been on its way.
      if (await findBan(tx, input.userId)) return { ok: false as const, reason: 'banned' as const };
      if (await isPublishingBlocked(tx, input.userId)) {
        return { ok: false as const, reason: 'accountBlocked' as const };
      }
      const isUpdate = input.mode === 'update' || input.mode === 'automatic';
      if (isUpdate && (current.status !== 'published' || current.slug !== input.slug)) {
        return { ok: false as const, reason: 'notLive' as const };
      }
      if (input.mode === 'automatic' && !current.autoPublishes) {
        return { ok: false as const, reason: 'autoOff' as const };
      }
      if (!current.isCurrent) return { ok: false as const, reason: 'stale' as const };

      if (current.slug !== input.slug) {
        if (await isSlugHeld(tx, input.slug, input.portfolioId)) {
          return { ok: false as const, reason: 'slugHeld' as const };
        }
        await tx.select({ id: users.id }).from(users).where(eq(users.id, input.userId)).for('update');
        const changes = await countSlugChanges(tx, input.userId, input.changeWindowDays);
        // Deleting a portfolio gives up its address too. Without this, publishing and deleting in
        // turn would put any number of addresses on hold.
        if (changes >= input.maxReleases) return { ok: false as const, reason: 'releaseLimit' as const };
        if (current.slug) {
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
      // The address may have been released, and put on hold, while this waited to claim it.
      if (current.slug !== input.slug && (await isSlugHeld(tx, input.slug, input.portfolioId))) {
        throw new SlugHeldError();
      }
      return {
        ok: true as const,
        slug: published.slug,
        publishedAt: published.publishedAt,
        previousSlug: current.slug,
      };
    });
  } catch (error) {
    if (error instanceof SlugHeldError) return { ok: false, reason: 'slugHeld' };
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

/** Whether edits to a live page go live by themselves. */
export async function setAutoPublishes(
  db: Database,
  userId: string,
  portfolioId: string,
  autoPublishes: boolean,
): Promise<boolean> {
  const rows = await db
    .update(portfolios)
    .set({ autoPublishes })
    .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
    .returning({ id: portfolios.id });
  return rows.length > 0;
}

/**
 * Live pages that should have been updated by themselves and were not, because the browser was gone
 * too soon. Left alone for an hour, so nobody's page changes while they are at work on it. After a week
 * it is no accident any more: such a page cannot be published as it is, and its editor says why.
 */
export async function listPagesToUpdate(
  db: Database,
  limit: number,
): Promise<{ portfolioId: string; userId: string }[]> {
  return db
    .select({ portfolioId: portfolios.id, userId: portfolios.userId })
    .from(portfolios)
    .where(
      and(
        eq(portfolios.autoPublishes, true),
        ownerIsNotBanned(),
        lte(portfolios.updatedAt, sql`now() - interval '1 hour'`),
        gte(portfolios.updatedAt, sql`now() - interval '7 days'`),
        isBehindDraft(),
      ),
    )
    .orderBy(desc(portfolios.updatedAt))
    .limit(limit);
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
  hidesBadge: boolean;
  /** Its owner wants it at a subdomain of ours too. */
  usesSubdomain: boolean;
  /** The owner's own domain, once it is proven and points here. */
  ownHostname: string | null;
  /** When the owner's premium ends or has ended. */
  premiumEnd: Date | null;
} | null> {
  const [row] = await db
    .select({
      id: portfolios.id,
      snapshot: portfolios.publishedSnapshot,
      isSearchHidden: portfolios.isSearchHidden,
      acceptsMessages: portfolios.acceptsMessages,
      publishedAt: portfolios.publishedAt,
      hidesBadge: portfolios.hidesBadge,
      usesSubdomain: portfolios.usesSubdomain,
      ownHostname: liveHostname,
      premiumEnd: ownerPremiumEnd,
    })
    .from(portfolios)
    .leftJoin(customDomains, eq(customDomains.portfolioId, portfolios.id))
    .where(and(eq(portfolios.slug, slug), eq(portfolios.status, 'published'), ownerIsNotBanned()))
    .limit(1);
  if (!row?.snapshot) return null;
  return {
    id: row.id,
    snapshot: row.snapshot,
    isSearchHidden: row.isSearchHidden,
    acceptsMessages: row.acceptsMessages,
    publishedAt: row.publishedAt,
    hidesBadge: row.hidesBadge,
    usesSubdomain: row.usesSubdomain,
    ownHostname: row.ownHostname,
    premiumEnd: row.premiumEnd,
  };
}

/** Slugs of every published, search-visible portfolio, for the sitemap. */
export async function listPublishedSlugs(
  db: Database,
): Promise<{ slug: string; publishedAt: Date | null }[]> {
  const rows = await db
    .select({ slug: portfolios.slug, publishedAt: portfolios.publishedAt })
    .from(portfolios)
    .where(and(eq(portfolios.status, 'published'), eq(portfolios.isSearchHidden, false), ownerIsNotBanned()))
    .orderBy(desc(portfolios.publishedAt))
    .limit(5000);
  return rows.flatMap((row) => (row.slug ? [{ slug: row.slug, publishedAt: row.publishedAt }] : []));
}
