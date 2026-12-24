import type { OpenReport, ReportReason } from '@folix/db';

import { REASONS_BY_HARM } from '@/lib/report-reasons';

export type ReportedPage = {
  portfolioId: string;
  name: string;
  /** Where the page is now. Null when it has no address. */
  slug: string | null;
  isPublic: boolean;
  /** The most harmful reason given, used to suggest one for a takedown. */
  mainReason: ReportReason;
  reports: { id: string; reason: ReportReason; details: string; reportedSlug: string; createdAt: string }[];
};

/**
 * One entry per reported page. The most harmful come first, then those with the most reports.
 * Reports arrive oldest first, so pages that are otherwise equal keep that order.
 */
export function groupReports(reports: readonly OpenReport[]): ReportedPage[] {
  const pages = new Map<string, ReportedPage>();
  for (const report of reports) {
    const page = pages.get(report.portfolioId) ?? {
      portfolioId: report.portfolioId,
      name: report.page.name?.trim() || 'Untitled portfolio',
      slug: report.page.slug,
      isPublic: report.page.status === 'published',
      mainReason: report.reason,
      reports: [],
    };
    page.reports.push({
      id: report.id,
      reason: report.reason,
      details: report.details,
      reportedSlug: report.reportedSlug,
      createdAt: report.createdAt.toISOString(),
    });
    if (getHarm(report.reason) < getHarm(page.mainReason)) page.mainReason = report.reason;
    pages.set(report.portfolioId, page);
  }
  return [...pages.values()].sort(
    (a, b) => getHarm(a.mainReason) - getHarm(b.mainReason) || b.reports.length - a.reports.length,
  );
}

function getHarm(reason: ReportReason): number {
  return REASONS_BY_HARM.indexOf(reason);
}
