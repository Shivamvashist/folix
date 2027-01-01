// Public API of @folix/db. Storage only: business rules live in the caller.
export { createDb, createPool, type Database, type DatabasePool } from './client';
export { pingDatabase } from './health';
export {
  type AccountExport,
  countActiveSessions,
  deleteAccount,
  findUserRole,
  getAccountExport,
} from './queries/account';
export {
  type AdminActor,
  type AuditEntry,
  consumeNonce,
  listAudit,
  type TimeCursor,
} from './queries/admin-audit';
export {
  type AiCall,
  type AiUsage,
  getAiOverview,
  getAiUseOf,
  listAiCalls,
  recordAiUsage,
  setAiPrice,
} from './queries/ai-usage';
export { type Ban, type BanResult, endSessions, findBan, setBan } from './queries/bans';
export {
  findUserRecord,
  listPagesOfUser,
  listSignInMethods,
  listUsers,
  type UserFilter,
  type UserRecord,
} from './queries/people';
export { countActiveUsers, getBreakdowns, getStanding, listMetrics, type MetricRow } from './queries/stats';
export {
  countTemplateUse,
  listOffTemplates,
  listTemplateSettings,
  setTemplateLive,
  type TemplateUse,
} from './queries/template-settings';
export { recordSiteVisit, recordUserDay, type SiteVisit } from './queries/usage';
export { countWaitlist, joinWaitlist, type WaitlistEntry } from './queries/waitlist';
export {
  countPremiumAccounts,
  endPasses,
  findPremiumEnd,
  findWantedPass,
  getPremiumInterest,
  givePass,
  listPasses,
  listWantedPasses,
  type PremiumInterest,
  recordPremiumEvent,
  setHidesBadge,
} from './queries/premium';
export {
  askForDomain,
  type DomainToCheck,
  findDomain,
  findPageByHostname,
  isHostnameLive,
  listHeldHostnames,
  listLiveDomains,
  listWaitingDomains,
  markDomainHeld,
  noteDomainChecked,
  type OwnDomain,
  removeDomain,
  setDomainLive,
  setUsesSubdomain,
} from './queries/domains';
export {
  createPortfolioWithinLimit,
  deletePortfolio,
  findPortfolioForUser,
  listPortfolioDraftsByUser,
  listPortfoliosByUser,
  saveDraft,
  type PortfolioDraft,
  type PortfolioSummary,
} from './queries/portfolios';
export {
  findPublishedBySlug,
  isPublishingBlocked,
  listPagesToUpdate,
  listPublishedSlugs,
  publishPortfolio,
  setAutoPublishes,
  setSearchHidden,
  unpublishPortfolio,
  type PublishFailure,
  type PublishMode,
} from './queries/publishing';
export {
  countUnreadMessages,
  createMessage,
  deleteMessages,
  findMessage,
  listDailyMessages,
  listDailyViews,
  listMessages,
  listTotalViews,
  markAllMessagesRead,
  recordView,
  setAcceptsMessages,
  setMessagesStatus,
  type CreateMessageResult,
  type DailyMessages,
  type DailyViews,
  type InboxMessage,
  type MessageCursor,
  type MessageQuery,
} from './queries/engagement';
export {
  countReportedPages,
  dismissReports,
  endTakedown,
  findPageOfUser,
  findPortfolioIdBySlug,
  listOpenReports,
  listTakenDownPages,
  type OpenReport,
  takeDownPortfolio,
  type TakenDownPage,
} from './queries/moderation';
export { cleanUpExpired, type CleanupResult } from './queries/cleanup';
export { consumeRateLimit, type RateLimitResult } from './queries/rate-limits';
export { createReport } from './queries/reports';
export { countSlugChanges, findSlugRedirect, getSlugHolder, type SlugHolder } from './queries/slugs';
export * as schema from './schema';
export {
  REPORT_REASONS,
  type PortfolioRow,
  type PortfolioStatus,
  type PublishedSnapshot,
  type ReportReason,
  type UserRole,
} from './schema';
