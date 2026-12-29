import { and, count, eq, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { portfolios } from '../schema/portfolios';
import type { ReportReason } from '../schema/report-reasons';
import { reports } from '../schema/reports';

type CreateReportInput = {
  portfolioId: string;
  slug: string;
  reason: ReportReason;
  details: string;
  /** Open reports one page may collect. Past it, new reports are accepted but not stored. */
  maxOpen: number;
};

/**
 * Stores a visitor's report. One page can only fill the table up to `maxOpen` open reports,
 * so a script cannot flood it: the page is locked while counting, or a burst would slip past.
 * The same report arriving twice is stored once. Returns whether the report was stored.
 */
export async function createReport(db: Database, input: CreateReportInput): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx
      .select({ id: portfolios.id })
      .from(portfolios)
      .where(eq(portfolios.id, input.portfolioId))
      .for('update');
    const [open] = await tx
      .select({
        total: count(),
        same: sql<number>`count(*) filter (where ${reports.reason} = ${input.reason} and ${reports.details} = ${input.details})::int`,
      })
      .from(reports)
      .where(and(eq(reports.portfolioId, input.portfolioId), eq(reports.status, 'open')));
    if ((open?.total ?? 0) >= input.maxOpen || (open?.same ?? 0) > 0) return false;

    await tx.insert(reports).values({
      portfolioId: input.portfolioId,
      slug: input.slug,
      reason: input.reason,
      details: input.details,
    });
    return true;
  });
}
