import { listPublishedSlugs } from '@folix/db';
import type { MetadataRoute } from 'next';

import { getPublicPortfolioRoute } from '@/config/routes';
import { SITE } from '@/config/site';
import { db } from '@/server/db';

/** The landing page plus every published portfolio that has not opted out of search. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const home = { url: SITE.url, changeFrequency: 'weekly' as const, priority: 1 };
  try {
    const portfolios = await listPublishedSlugs(db);
    return [
      home,
      ...portfolios.map((portfolio) => ({
        url: `${SITE.url}${getPublicPortfolioRoute(portfolio.slug)}`,
        lastModified: portfolio.publishedAt ?? undefined,
        changeFrequency: 'monthly' as const,
        priority: 0.6,
      })),
    ];
  } catch (error) {
    // The sitemap must never fail the build or the request: fall back to the landing page.
    console.error('[sitemap] could not list portfolios', error);
    return [home];
  }
}
