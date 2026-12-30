import { type OpenReport, REPORT_REASONS, type ReportReason } from '@folix/db';
import { describe, expect, it } from 'vitest';

import { groupReports } from '@/lib/group-reports';
import { REASONS_BY_HARM } from '@/lib/report-reasons';

let next = 0;
function report(
  portfolioId: string,
  reason: ReportReason,
  page: Partial<OpenReport['page']> = {},
): OpenReport {
  next += 1;
  return {
    id: `report-${next}`,
    portfolioId,
    userId: 'an-owner',
    reportedSlug: 'shivam',
    reason,
    details: '',
    createdAt: new Date(Date.UTC(2026, 0, 1, 0, next)),
    page: { slug: 'shivam', name: 'Shivam', status: 'published', ...page },
  };
}

describe('groupReports', () => {
  it('returns nothing for no reports', () => {
    expect(groupReports([])).toEqual([]);
  });

  it('puts every report about one page together and picks the most harmful reason', () => {
    const [page, ...rest] = groupReports([report('a', 'other'), report('a', 'scam'), report('a', 'spam')]);
    expect(rest).toHaveLength(0);
    expect(page?.reports.map((item) => item.reason)).toEqual(['other', 'scam', 'spam']);
    expect(page?.mainReason).toBe('scam');
  });

  it('puts one scam report above many spam reports', () => {
    const pages = groupReports([report('spam', 'spam'), report('spam', 'spam'), report('scam', 'scam')]);
    expect(pages.map((page) => page.portfolioId)).toEqual(['scam', 'spam']);
  });

  it('orders equal harm by the number of reports, then by who has waited longest', () => {
    const pages = groupReports([
      report('first', 'spam'),
      report('second', 'spam'),
      report('most', 'spam'),
      report('most', 'spam'),
    ]);
    expect(pages.map((page) => page.portfolioId)).toEqual(['most', 'first', 'second']);
  });

  it('handles a page with no name or address that is not public', () => {
    const [page] = groupReports([report('a', 'spam', { name: '  ', slug: null, status: 'unpublished' })]);
    expect(page).toMatchObject({ name: 'Untitled portfolio', slug: null, isPublic: false });
  });

  it('knows how harmful every reason is', () => {
    expect([...REASONS_BY_HARM].sort()).toEqual([...REPORT_REASONS].sort());
  });
});
