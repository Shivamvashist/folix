import { listPublishedSlugs } from '@folix/db';
import type { MetadataRoute } from 'next';

import { getPublicPortfolioRoute, ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';
import { PRIVACY } from '@/content/privacy';
import { TERMS } from '@/content/terms';
import { env } from '@/env';
import { db } from '@/server/db';

/** The landing page, the legal pages, and every published portfolio that has not opted out of search. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [{ url: SITE.url, changeFrequency: 'weekly', priority: 1 }];
  // The legal pages are drafts until there is an address to write to.
  if (env.CONTACT_EMAIL) {
    pages.push(
      { url: `${SITE.url}${ROUTES.privacy}`, lastModified: PRIVACY.updated, priority: 0.2 },
      { url: `${SITE.url}${ROUTES.terms}`, lastModified: TERMS.updated, priority: 0.2 },
    );
  }
  try {
    const portfolios = await listPublishedSlugs(db);
    return [
      ...pages,
      ...portfolios.map((portfolio) => ({
        url: `${SITE.url}${getPublicPortfolioRoute(portfolio.slug)}`,
        lastModified: portfolio.publishedAt ?? undefined,
        changeFrequency: 'monthly' as const,
        priority: 0.6,
      })),
    ];
  } catch (error) {
    // The sitemap must never fail the build or the request: fall back to our own pages.
    console.error('[sitemap] could not list portfolios', error);
    return pages;
  }
}
