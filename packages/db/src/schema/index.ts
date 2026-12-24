// Every table, one file per domain. drizzle-kit reads this file to generate migrations.
export { accounts, sessions, USER_ROLES, type UserRole, users, verifications } from './auth';
export { messages, type MessageRow, portfolioViews } from './engagement';
export {
  PORTFOLIO_STATUSES,
  portfolios,
  type PortfolioRow,
  type PortfolioStatus,
  type PublishedSnapshot,
} from './portfolios';
export { REPORT_REASONS, type ReportReason } from './report-reasons';
export { REPORT_STATUSES, reports, type ReportStatus } from './reports';
export { slugHistory, type SlugHistoryRow } from './slug-history';
