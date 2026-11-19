// Public API of @folix/db. Storage only: business rules live in the caller.
export { createDb, type Database } from './client';
export { pingDatabase } from './health';
export {
  createPortfolioWithinLimit,
  deletePortfolio,
  findPortfolioForUser,
  findPublishedBySlug,
  getSlugHolder,
  listPortfoliosByUser,
  listPublishedSlugs,
  publishPortfolio,
  saveDraft,
  unpublishPortfolio,
  type PortfolioSummary,
} from './queries/portfolios';
export * as schema from './schema';
export type { PortfolioRow, PortfolioStatus, PublishedSnapshot } from './schema';
