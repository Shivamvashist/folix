/** Fixed sets the database, the app and the admin contract share. No Zod in this file. */

/** Why a page was reported or taken down, or an account banned. */
export const REPORT_REASONS = ['spam', 'impersonation', 'scam', 'offensive', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** The parts of Folix a visit is counted for. */
export const AREAS = ['home', 'tour', 'login', 'app'] as const;
export type VisitArea = (typeof AREAS)[number];

/** Where a visit came from, as a group. The address itself is never stored. */
export const SOURCES = ['direct', 'search', 'social', 'portfolio', 'other'] as const;
export type VisitSource = (typeof SOURCES)[number];

/** Everything an admin can change. Each one leaves a row in the audit log. */
export const ADMIN_ACTIONS = [
  'userBanned',
  'userUnbanned',
  'pageTakenDown',
  'pageRestored',
  'pageReleased',
  'reportsDismissed',
  'templateSwitchedOn',
  'templateSwitchedOff',
  'aiPriceSet',
  'passGiven',
  'passEnded',
] as const;
export type AdminAction = (typeof ADMIN_ACTIONS)[number];
