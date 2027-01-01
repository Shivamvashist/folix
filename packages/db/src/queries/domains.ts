import { and, asc, eq, gte, ne, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { customDomains, type DomainStatus } from '../schema/custom-domains';
import { portfolios } from '../schema/portfolios';
import { ownerPremiumEnd } from './premium';

/** The addresses of a page beside the free one: a subdomain of ours, and a domain of its owner. */

export type OwnDomain = { hostname: string; status: DomainStatus };

/** For a query on `portfolios` joined with its domain: the domain, if it is live. */
export const liveHostname = sql<
  string | null
>`case when ${customDomains.status} = 'live' then ${customDomains.hostname} end`;

/** The domain of one of the account's portfolios. Null without one, and for somebody else's portfolio. */
export async function findDomain(
  db: Database,
  userId: string,
  portfolioId: string,
): Promise<OwnDomain | null> {
  const [row] = await db
    .select({ hostname: customDomains.hostname, status: customDomains.status })
    .from(customDomains)
    .innerJoin(portfolios, eq(portfolios.id, customDomains.portfolioId))
    .where(and(eq(customDomains.portfolioId, portfolioId), eq(portfolios.userId, userId)));
  return row ?? null;
}

/** Every domain of an account that is live, to let go of them with the account. */
export async function listLiveHostnames(db: Database, userId: string): Promise<string[]> {
  const rows = await db
    .select({ hostname: customDomains.hostname })
    .from(customDomains)
    .innerJoin(portfolios, eq(portfolios.id, customDomains.portfolioId))
    .where(and(eq(portfolios.userId, userId), eq(customDomains.status, 'live')));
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
      .select({ hostname: customDomains.hostname, status: customDomains.status })
      .from(customDomains)
      .where(eq(customDomains.portfolioId, portfolioId));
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
        checkedAt: sql`now()`,
      })
      .where(asked);
    const [portfolio] = await tx
      .select({ slug: portfolios.slug })
      .from(portfolios)
      .where(eq(portfolios.id, portfolioId));
    return { slug: portfolio?.slug ?? null, lost: lost.map((row) => row.portfolioId) };
  });
}

/** Notes that a domain was looked at, so the daily check takes the ones that have waited longest. */
export async function noteDomainChecked(db: Database, portfolioId: string): Promise<void> {
  await db
    .update(customDomains)
    .set({ checkedAt: sql`now()` })
    .where(eq(customDomains.portfolioId, portfolioId));
}

/** Takes a domain off a portfolio. Returns what it was. */
export async function removeDomain(
  db: Database,
  userId: string,
  portfolioId: string,
): Promise<OwnDomain | null> {
  const domain = await findDomain(db, userId, portfolioId);
  if (domain) await db.delete(customDomains).where(eq(customDomains.portfolioId, portfolioId));
  return domain;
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

export type WaitingDomain = { portfolioId: string; userId: string; hostname: string };

/** Domains asked for in the last two weeks that are not live yet, of accounts with a running pass. */
export function listWaitingDomains(db: Database, limit: number): Promise<WaitingDomain[]> {
  return db
    .select({
      portfolioId: customDomains.portfolioId,
      userId: portfolios.userId,
      hostname: customDomains.hostname,
    })
    .from(customDomains)
    .innerJoin(portfolios, eq(portfolios.id, customDomains.portfolioId))
    .where(
      and(
        eq(customDomains.status, 'pending'),
        gte(customDomains.createdAt, sql`now() - interval '14 days'`),
        sql`${ownerPremiumEnd} > now()`,
      ),
    )
    .orderBy(sql`${customDomains.checkedAt} asc nulls first`, asc(customDomains.createdAt))
    .limit(limit);
}
