import { PREMIUM_GRACE_DAYS } from '@folix/schema';
import { and, asc, eq, gte, inArray, isNotNull, ne, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { customDomains, type DomainStatus } from '../schema/custom-domains';
import { portfolios } from '../schema/portfolios';
import { ownerPremiumEnd } from './premium';

/** The addresses of a page beside the free one: a subdomain of ours, and a domain of its owner. */

export type OwnDomain = {
  hostname: string;
  status: DomainStatus;
  /** The service that hosts us was asked to answer for it, so it has to be told when that ends. */
  isHeld: boolean;
  /** It is live, and did not lead here when we last looked. */
  isBroken: boolean;
  /** That has gone on for so long that the page goes by its other addresses until it is repaired. */
  isResting: boolean;
};

/**
 * Broken at every look for a day and a half, which is three daily looks. Measured to the last look and not
 * to now, so one bad answer never counts for more because the next look is late.
 */
const isResting = sql<boolean>`coalesce(${customDomains.checkedAt} - ${customDomains.brokenSince} >= interval '36 hours', false)`;

const ownDomain = {
  hostname: customDomains.hostname,
  status: customDomains.status,
  isHeld: sql<boolean>`${customDomains.heldAt} is not null`,
  isBroken: sql<boolean>`${customDomains.brokenSince} is not null`,
  isResting,
};

/** For a query on `portfolios` joined with its domain: the domain, if it is live and leads here. */
export const liveHostname = sql<
  string | null
>`case when ${customDomains.status} = 'live' and not ${isResting} then ${customDomains.hostname} end`;

/** The domain of one of the account's portfolios. Null without one, and for somebody else's portfolio. */
export async function findDomain(
  db: Database,
  userId: string,
  portfolioId: string,
): Promise<OwnDomain | null> {
  const [row] = await db
    .select(ownDomain)
    .from(customDomains)
    .innerJoin(portfolios, eq(portfolios.id, customDomains.portfolioId))
    .where(and(eq(customDomains.portfolioId, portfolioId), eq(portfolios.userId, userId)));
  return row ?? null;
}

/** Every domain of an account that we answer for, live or not yet, to let go of them with the account. */
export async function listHeldHostnames(db: Database, userId: string): Promise<string[]> {
  const rows = await db
    .select({ hostname: customDomains.hostname })
    .from(customDomains)
    .innerJoin(portfolios, eq(portfolios.id, customDomains.portfolioId))
    .where(and(eq(portfolios.userId, userId), isNotNull(customDomains.heldAt)));
  return rows.map((row) => row.hostname);
}

/**
 * Notes that a portfolio wants a domain. Asking proves nothing, so it waits until the check has passed.
 * Returns what it had before, or null when the portfolio is not theirs.
 */
export async function askForDomain(
  db: Database,
  userId: string,
  portfolioId: string,
  hostname: string,
): Promise<{ slug: string | null; previous: OwnDomain | null } | null> {
  return db.transaction(async (tx) => {
    const [portfolio] = await tx
      .select({ slug: portfolios.slug })
      .from(portfolios)
      .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
      .for('update');
    if (!portfolio) return null;
    const [previous] = await tx
      .select(ownDomain)
      .from(customDomains)
      .where(eq(customDomains.portfolioId, portfolioId))
      // A check may be putting it live right now.
      .for('update');
    if (previous?.hostname !== hostname) {
      await tx.delete(customDomains).where(eq(customDomains.portfolioId, portfolioId));
      await tx.insert(customDomains).values({ portfolioId, hostname });
    }
    return { slug: portfolio.slug, previous: previous ?? null };
  });
}

/**
 * Puts a page on its domain, after the check has passed. Whoever had the same one live before loses it: the
 * proof is in the settings of the domain, so this is the one who owns it now. Returns the address of the page
 * and the portfolios that lost it. Null when the domain was changed or removed in the meantime.
 */
export async function setDomainLive(
  db: Database,
  portfolioId: string,
  hostname: string,
): Promise<{ slug: string | null; lost: string[] } | null> {
  return db.transaction(async (tx) => {
    const asked = and(eq(customDomains.portfolioId, portfolioId), eq(customDomains.hostname, hostname));
    const [own] = await tx.select({ id: customDomains.id }).from(customDomains).where(asked).for('update');
    if (!own) return null;
    const lost = await tx
      .delete(customDomains)
      .where(
        and(
          eq(customDomains.hostname, hostname),
          eq(customDomains.status, 'live'),
          ne(customDomains.portfolioId, portfolioId),
        ),
      )
      .returning({ portfolioId: customDomains.portfolioId });
    await tx
      .update(customDomains)
      .set({
        status: 'live',
        liveAt: sql`coalesce(${customDomains.liveAt}, now())`,
        heldAt: sql`coalesce(${customDomains.heldAt}, now())`,
        checkedAt: sql`now()`,
        brokenSince: null,
      })
      .where(asked);
    const [portfolio] = await tx
      .select({ slug: portfolios.slug })
      .from(portfolios)
      .where(eq(portfolios.id, portfolioId));
    return { slug: portfolio?.slug ?? null, lost: lost.map((row) => row.portfolioId) };
  });
}

/**
 * Notes that the service that hosts us is about to be asked to answer for a domain. False when the domain was
 * changed or removed in the meantime.
 */
export async function markDomainHeld(db: Database, portfolioId: string, hostname: string): Promise<boolean> {
  const rows = await db
    .update(customDomains)
    .set({ heldAt: sql`coalesce(${customDomains.heldAt}, now())` })
    .where(and(eq(customDomains.portfolioId, portfolioId), eq(customDomains.hostname, hostname)))
    .returning({ id: customDomains.id });
  return rows.length > 0;
}

/**
 * Notes that a domain was looked at, so the daily check takes the ones that have waited longest, and for a live
 * one whether it still leads here. Returns how it stands now, or null when it was changed or removed.
 */
export async function noteDomainChecked(
  db: Database,
  portfolioId: string,
  hostname: string,
  isBroken = false,
): Promise<OwnDomain | null> {
  const [row] = await db
    .update(customDomains)
    .set({
      checkedAt: sql`now()`,
      brokenSince: isBroken ? sql`coalesce(${customDomains.brokenSince}, now())` : null,
    })
    .where(and(eq(customDomains.portfolioId, portfolioId), eq(customDomains.hostname, hostname)))
    .returning(ownDomain);
  return row ?? null;
}

/** Takes a domain off a portfolio. Returns what it was at that moment. */
export async function removeDomain(
  db: Database,
  userId: string,
  portfolioId: string,
): Promise<OwnDomain | null> {
  const theirs = db
    .select({ id: portfolios.id })
    .from(portfolios)
    .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)));
  const [row] = await db
    .delete(customDomains)
    .where(inArray(customDomains.portfolioId, theirs))
    .returning(ownDomain);
  return row ?? null;
}

/** Whether any page is on this domain now. */
export async function isHostnameLive(db: Database, hostname: string): Promise<boolean> {
  return (await findPageByHostname(db, hostname)) !== null;
}

/** Which portfolio a visitor to this domain came for. Whether it may be shown is not answered here. */
export async function findPageByHostname(
  db: Database,
  hostname: string,
): Promise<{ portfolioId: string; slug: string | null } | null> {
  const [row] = await db
    .select({ portfolioId: portfolios.id, slug: portfolios.slug })
    .from(customDomains)
    .innerJoin(portfolios, eq(portfolios.id, customDomains.portfolioId))
    .where(and(eq(customDomains.hostname, hostname), eq(customDomains.status, 'live')));
  return row ?? null;
}

/** Shows the page at a subdomain of ours too, or stops that. Returns the address to refresh. */
export async function setUsesSubdomain(
  db: Database,
  userId: string,
  portfolioId: string,
  usesSubdomain: boolean,
): Promise<{ slug: string | null } | null> {
  const [row] = await db
    .update(portfolios)
    .set({ usesSubdomain })
    .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
    .returning({ slug: portfolios.slug });
  return row ?? null;
}

/** A domain to look at, with what finds it again. */
export type DomainToCheck = { portfolioId: string; userId: string; hostname: string };

const domainToCheck = {
  portfolioId: customDomains.portfolioId,
  userId: portfolios.userId,
  hostname: customDomains.hostname,
};
const longestWaitFirst = sql`${customDomains.checkedAt} asc nulls first`;

/** Domains asked for in the last two weeks that are not live yet, of accounts with a running pass. */
export function listWaitingDomains(db: Database, limit: number): Promise<DomainToCheck[]> {
  return db
    .select(domainToCheck)
    .from(customDomains)
    .innerJoin(portfolios, eq(portfolios.id, customDomains.portfolioId))
    .where(
      and(
        eq(customDomains.status, 'pending'),
        gte(customDomains.createdAt, sql`now() - interval '14 days'`),
        sql`${ownerPremiumEnd} > now()`,
      ),
    )
    .orderBy(longestWaitFirst, asc(customDomains.createdAt))
    .limit(limit);
}

/** Domains that are live and in use, to see whether they still lead here. */
export function listLiveDomains(db: Database, limit: number): Promise<DomainToCheck[]> {
  return db
    .select(domainToCheck)
    .from(customDomains)
    .innerJoin(portfolios, eq(portfolios.id, customDomains.portfolioId))
    .where(
      and(
        eq(customDomains.status, 'live'),
        sql`${ownerPremiumEnd} + make_interval(days => ${PREMIUM_GRACE_DAYS}) > now()`,
      ),
    )
    .orderBy(longestWaitFirst, asc(customDomains.createdAt))
    .limit(limit);
}
