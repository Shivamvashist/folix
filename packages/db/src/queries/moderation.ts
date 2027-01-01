import { and, desc, eq, inArray, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { portfolios, type PortfolioStatus } from '../schema/portfolios';
import type { ReportReason } from '../schema/report-reasons';
import { reports } from '../schema/reports';
import { type AdminActor, writeAudit } from './admin-audit';

/**
 * Storage for moderation: reading reports, taking pages down, putting them back. Nothing here
 * filters by owner, so every caller must have checked that the user is an admin first.
 */

export type OpenReport = {
  id: string;
  portfolioId: string;
  userId: string;
  /** The address that was reported. */
  reportedSlug: string;
  reason: ReportReason;
  details: string;
  createdAt: Date;
  page: { slug: string | null; name: string | null; status: PortfolioStatus };
};

/** The name visitors see. The draft's only when nothing is published: it can differ. */
const pageName = sql<
  string | null
>`coalesce(${portfolios.publishedSnapshot}->'content'->'basics'->>'name', ${portfolios.draftContent}->'basics'->>'name')`;

/**
 * Reports nobody has dealt with, oldest first, for up to `maxPages` pages. The pages come by how
 * harmful the worst thing said about them is (`reasonsByHarm`, worst first), then by age, so a
 * flood of small reports cannot push a serious one out of sight.
 */
export async function listOpenReports(
  db: Database,
  reasonsByHarm: readonly ReportReason[],
  maxPages = 50,
): Promise<OpenReport[]> {
  const harm = sql`min(array_position(array[${sql.join(
    reasonsByHarm.map((reason) => sql`${reason}`),
    sql`, `,
  )}]::text[], ${reports.reason}))`;
  const pages = await db
    .select({ portfolioId: reports.portfolioId })
    .from(reports)
    .where(eq(reports.status, 'open'))
    .groupBy(reports.portfolioId)
    .orderBy(harm, sql`min(${reports.createdAt})`)
    .limit(maxPages);
  if (pages.length === 0) return [];
  return db
    .select({
      id: reports.id,
      portfolioId: reports.portfolioId,
      userId: portfolios.userId,
      reportedSlug: reports.slug,
      reason: reports.reason,
      details: reports.details,
      createdAt: reports.createdAt,
      page: { slug: portfolios.slug, name: pageName, status: portfolios.status },
    })
    .from(reports)
    .innerJoin(portfolios, eq(portfolios.id, reports.portfolioId))
    .where(
      and(
        eq(reports.status, 'open'),
        inArray(
          reports.portfolioId,
          pages.map((page) => page.portfolioId),
        ),
      ),
    )
    .orderBy(reports.createdAt, reports.id);
}

/** How many pages have open reports. */
export async function countReportedPages(db: Database): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`count(distinct ${reports.portfolioId})::int` })
    .from(reports)
    .where(eq(reports.status, 'open'));
  return row?.total ?? 0;
}

export type TakenDownPage = {
  portfolioId: string;
  slug: string | null;
  name: string | null;
  reason: ReportReason | null;
  takenDownAt: Date | null;
  /** False when nothing was published, so there is no page to put back online. */
  canGoLive: boolean;
  /** Addresses of the same owner that are still online. A takedown does not touch them. */
  otherLiveSlugs: string[];
};

/** Pages that are down, the latest first. */
export async function listTakenDownPages(db: Database, limit = 100): Promise<TakenDownPage[]> {
  const pages = await db
    .select({
      portfolioId: portfolios.id,
      userId: portfolios.userId,
      slug: portfolios.slug,
      name: pageName,
      reason: portfolios.takedownReason,
      takenDownAt: portfolios.takenDownAt,
      canGoLive: sql<boolean>`${portfolios.publishedSnapshot} is not null and ${portfolios.slug} is not null`,
    })
    .from(portfolios)
    .where(eq(portfolios.status, 'takenDown'))
    .orderBy(desc(portfolios.takenDownAt), portfolios.id)
    .limit(limit);
  if (pages.length === 0) return [];

  const live = await db
    .select({ userId: portfolios.userId, slug: portfolios.slug })
    .from(portfolios)
    .where(
      and(
        eq(portfolios.status, 'published'),
        inArray(
          portfolios.userId,
          pages.map((page) => page.userId),
        ),
      ),
    )
    .orderBy(portfolios.slug);
  return pages.map(({ userId, ...page }) => ({
    ...page,
    otherLiveSlugs: live.flatMap((row) => (row.userId === userId && row.slug ? [row.slug] : [])),
  }));
}

/** The portfolio at an address right now, whatever its status. */
export async function findPortfolioIdBySlug(db: Database, slug: string): Promise<string | null> {
  const [row] = await db.select({ id: portfolios.id }).from(portfolios).where(eq(portfolios.slug, slug));
  return row?.id ?? null;
}

type PageTarget = {
  portfolioId: string;
  /** Only when the page belongs to this account. Somebody else's is treated as not there. */
  ownerId?: string;
  by: AdminActor;
};

const isTarget = ({ portfolioId, ownerId }: Omit<PageTarget, 'by'>) =>
  and(eq(portfolios.id, portfolioId), ownerId === undefined ? undefined : eq(portfolios.userId, ownerId));

/**
 * Takes a page down and closes its open reports, together. Taking down a page that is already
 * down changes nothing but still closes reports that arrived since. Returns the address to
 * refresh, or null when the portfolio is gone.
 */
export async function takeDownPortfolio(
  db: Database,
  { portfolioId, ownerId, reason, by }: PageTarget & { reason: ReportReason },
): Promise<{ slug: string | null; hasChanged: boolean } | null> {
  return db.transaction(async (tx) => {
    const [page] = await tx
      .select({ slug: portfolios.slug, status: portfolios.status, userId: portfolios.userId })
      .from(portfolios)
      .where(isTarget({ portfolioId, ownerId }))
      .for('update');
    if (!page) return null;
    const hasChanged = page.status !== 'takenDown';
    if (hasChanged) {
      await tx
        .update(portfolios)
        .set({ status: 'takenDown', takedownReason: reason, takenDownAt: sql`now()` })
        .where(eq(portfolios.id, portfolioId));
      await writeAudit(tx, by, { action: 'pageTakenDown', target: portfolioId, userId: page.userId, reason });
    }
    await tx
      .update(reports)
      .set({ status: 'reviewed', updatedAt: sql`now()` })
      .where(and(eq(reports.portfolioId, portfolioId), eq(reports.status, 'open')));
    return { slug: page.slug, hasChanged };
  });
}

/**
 * Ends a takedown. `live` puts the same page back online, for a takedown that was a mistake.
 * `unpublished` drops the old page and lets the owner publish again, for one they have fixed.
 * Returns null when the page is not taken down (any more).
 */
export async function endTakedown(
  db: Database,
  { portfolioId, ownerId, outcome, by }: PageTarget & { outcome: 'live' | 'unpublished' },
): Promise<{ slug: string | null; isLive: boolean } | null> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(portfolios)
      .set({
        // Without a snapshot and an address there is nothing to show, so it can only be unpublished.
        status:
          outcome === 'live'
            ? sql`case when ${portfolios.publishedSnapshot} is null or ${portfolios.slug} is null then 'unpublished' else 'published' end`
            : 'unpublished',
        ...(outcome === 'unpublished' ? { publishedSnapshot: null } : {}),
        takedownReason: null,
        takenDownAt: null,
      })
      .where(and(isTarget({ portfolioId, ownerId }), eq(portfolios.status, 'takenDown')))
      .returning({ slug: portfolios.slug, status: portfolios.status, userId: portfolios.userId });
    if (!row) return null;
    await writeAudit(tx, by, {
      action: outcome === 'live' ? 'pageRestored' : 'pageReleased',
      target: portfolioId,
      userId: row.userId,
    });
    return { slug: row.slug, isLive: row.status === 'published' };
  });
}

/** A page of one account as it is now. Null when that account has no such page. */
export async function findPageOfUser(
  db: Database,
  userId: string,
  portfolioId: string,
): Promise<{ slug: string | null; status: PortfolioStatus } | null> {
  const [page] = await db
    .select({ slug: portfolios.slug, status: portfolios.status })
    .from(portfolios)
    .where(isTarget({ portfolioId, ownerId: userId }));
  return page ?? null;
}

/**
 * Closes reports that need no action. Takes the reports that were on screen, not the page, so
 * one that arrives a moment later is not closed unread. Returns how many were closed.
 */
export async function dismissReports(db: Database, reportIds: string[], by: AdminActor): Promise<number> {
  if (reportIds.length === 0) return 0;
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(reports)
      .set({ status: 'dismissed', updatedAt: sql`now()` })
      .where(and(inArray(reports.id, reportIds), eq(reports.status, 'open')))
      .returning({ portfolioId: reports.portfolioId });
    if (rows.length === 0) return 0;
    const pages = await tx
      .select({ target: portfolios.id, userId: portfolios.userId })
      .from(portfolios)
      .where(
        inArray(
          portfolios.id,
          rows.map((row) => row.portfolioId),
        ),
      );
    for (const page of pages) await writeAudit(tx, by, { action: 'reportsDismissed', ...page });
    return rows.length;
  });
}
