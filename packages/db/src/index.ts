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
export { recordAiUsage, type AiUsage } from './queries/ai-usage';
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
