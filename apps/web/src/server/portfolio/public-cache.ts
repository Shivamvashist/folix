import 'server-only';

import { revalidateTag, updateTag } from 'next/cache';

import { getHostTag, getPortfolioIdTag, getPortfolioTag } from '@/server/portfolio/portfolio-data';

/**
 * Refreshes every cached public page a change can affect: each address involved, and anything
 * cached under the portfolio's id (redirects from its old addresses). For server actions.
 */
export function refreshPublicPages(portfolioId: string, slugs: readonly (string | null)[]): void {
  updateTag(getPortfolioIdTag(portfolioId));
  for (const slug of new Set(slugs)) {
    if (slug) updateTag(getPortfolioTag(slug));
  }
}

/** The same outside a server action, where `updateTag` is not allowed. */
export function expirePublicPages(portfolioId: string, slugs: readonly (string | null)[]): void {
  revalidateTag(getPortfolioIdTag(portfolioId), { expire: 0 });
  for (const slug of new Set(slugs)) {
    if (slug) revalidateTag(getPortfolioTag(slug), { expire: 0 });
  }
}

/** After a domain has begun or stopped showing a page. */
export function expireHost(hostname: string): void {
  revalidateTag(getHostTag(hostname), { expire: 0 });
}
