import 'server-only';

import { updateTag } from 'next/cache';

import { getPortfolioIdTag, getPortfolioTag } from '@/server/portfolio/portfolio-data';

/**
 * Refreshes every cached public page a change can affect: each address involved, and anything
 * cached under the portfolio's id (redirects from its old addresses).
 */
export function refreshPublicPages(portfolioId: string, slugs: readonly (string | null)[]): void {
  updateTag(getPortfolioIdTag(portfolioId));
  for (const slug of new Set(slugs)) {
    if (slug) updateTag(getPortfolioTag(slug));
  }
}
