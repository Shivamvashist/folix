// Public API of @folix/db. Storage only: business rules live in the caller.
export { createDb, createPool, type Database, type DatabasePool } from './client';
export { pingDatabase } from './health';
export { type AccountExport, deleteAccount, findUserRole, getAccountExport } from './queries/account';
export {
  createPortfolioWithinLimit,
  deletePortfolio,
  findPortfolioForUser,
  findPublishedBySlug,
  listPortfolioDraftsByUser,
  listPortfoliosByUser,
  listPublishedSlugs,
  publishPortfolio,
  saveDraft,
  setSearchHidden,
  unpublishPortfolio,
  type PortfolioDraft,
  type PortfolioSummary,
  type PublishFailure,
} from './queries/portfolios';
export {
  countUnreadMessages,
  createMessage,
  deleteMessages,
  listDailyViews,
  listMessages,
  listTotalViews,
  recordView,
  setAcceptsMessages,
  setMessagesStatus,
  type CreateMessageResult,
  type DailyViews,
  type InboxMessage,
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
