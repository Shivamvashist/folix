import type { PortfolioSummary } from '@folix/db';

/** What visitors get at a portfolio's address. */
export type PageState = 'live' | 'draft' | 'takenDown';

export function getPageState({ status, slug }: Pick<PortfolioSummary, 'status' | 'slug'>): PageState {
  if (status === 'takenDown') return 'takenDown';
  return status === 'published' && slug ? 'live' : 'draft';
}
