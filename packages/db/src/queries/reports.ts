import { and, count, eq } from 'drizzle-orm';

import type { Database } from '../client';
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
 * so a script cannot flood it. Returns whether the report was stored.
 */
export async function createReport(db: Database, input: CreateReportInput): Promise<boolean> {
  const [open] = await db
    .select({ total: count() })
    .from(reports)
    .where(and(eq(reports.portfolioId, input.portfolioId), eq(reports.status, 'open')));
  if ((open?.total ?? 0) >= input.maxOpen) return false;

  await db.insert(reports).values({
    portfolioId: input.portfolioId,
    slug: input.slug,
    reason: input.reason,
    details: input.details,
  });
  return true;
}
