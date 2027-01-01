// Every table, one file per domain. drizzle-kit reads this file to generate migrations.
export { adminAudit, adminNonces, templateSettings } from './admin';
export { AI_FEATURES, AI_OUTCOMES, type AiFeature, type AiOutcome, aiUsage } from './ai-usage';
export { accounts, sessions, USER_ROLES, type UserRole, users, verifications } from './auth';
export { customDomains, DOMAIN_STATUSES, type DomainStatus } from './custom-domains';
export { messages, portfolioViews } from './engagement';
export {
  PORTFOLIO_STATUSES,
  portfolios,
  type PortfolioRow,
  type PortfolioStatus,
  type PublishedSnapshot,
} from './portfolios';
export { premiumEvents, premiumPasses } from './premium';
export { rateLimits } from './rate-limits';
export { REPORT_REASONS, type ReportReason } from './report-reasons';
export { REPORT_STATUSES, reports, type ReportStatus } from './reports';
export { slugHistory } from './slug-history';
export { waitlist } from './waitlist';
export { aiPrices, COUNT_NAMES, type CountName, dailyCounts, siteVisits, userDays } from './usage';
