/** Why a page is reported, and why it is taken down: one list, so the two always match. */
export const REPORT_REASONS = ['spam', 'impersonation', 'scam', 'offensive', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
