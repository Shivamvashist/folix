import type { MetadataRoute } from 'next';
import { connection } from 'next/server';

import { getPublicPortfolioRoute, ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';
import { TERMS } from '@/content/terms';
import { env } from '@/env';
import { PRIVACY } from '@/server/legal';
import { listSearchablePages } from '@/server/portfolio/portfolio-data';

/** The landing page, the legal pages, and every published portfolio that has not opted out of search. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Never made at build time, when a database that is asleep would leave it empty.
  await connection();
  const pages: MetadataRoute.Sitemap = [
    { url: SITE.url, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE.url}${ROUTES.howItWorks}`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE.url}${ROUTES.waitlist}`, changeFrequency: 'monthly', priority: 0.8 },
  ];
  // The legal pages are drafts until there is an address to write to.
  if (env.CONTACT_EMAIL) {
    pages.push(
      { url: `${SITE.url}${ROUTES.privacy}`, lastModified: PRIVACY.updated, priority: 0.2 },
      { url: `${SITE.url}${ROUTES.terms}`, lastModified: TERMS.updated, priority: 0.2 },
    );
  }
  try {
    const portfolios = await listSearchablePages();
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
