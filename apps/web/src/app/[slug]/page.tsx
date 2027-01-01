import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { PublicPortfolio } from '@/components/public/public-portfolio';
import { getPublicPortfolioRoute } from '@/config/routes';
import { toLookupSlug } from '@/lib/slug-param';
import { findPublicPage } from '@/server/portfolio/portfolio-data';
import { getPublicMetadata, NOT_FOUND_METADATA } from '@/server/portfolio/public-metadata';

type PublicPageProps = PageProps<'/[slug]'>;

/**
 * This page reads its slug outside Suspense on purpose, so a missing page is a real 404 and an
 * old address a real redirect. That blocks navigation until the page is ready, which is fine
 * for a page people arrive at from outside the app.
 */
export const instant = false;

/**
 * The first visit to an address waits for its finished page. Without this, production answers it
 * with an empty shell and a 200 whatever the page turns out to be, so an address that is missing
 * or taken down would look alive. `next dev` does not show the difference: check `next start`.
 */
export const ensureStatic = 'navigation';

export async function generateMetadata({ params }: PublicPageProps): Promise<Metadata> {
  const slug = toLookupSlug((await params).slug);
  const page = slug ? await findPublicPage(slug) : null;
  if (!slug || page?.kind !== 'portfolio') return NOT_FOUND_METADATA;

  return getPublicMetadata(slug, page);
}

/**
 * One sample address for the build, which lets the page read its address before anything
 * streams: a missing page answers with a real 404 and an old address with a real 307, which
 * search engines need. The sample belongs to nobody and renders the not-found page.
 *
 * Never list real pages here. One taken down or deleted after the build would come back online
 * with the deployment. Real pages render on their first visit and are cached under their tags.
 */
export function generateStaticParams(): { slug: string }[] {
  return [{ slug: 'folix-sample' }];
}

export default async function PublicPortfolioPage({ params }: PublicPageProps) {
  const slug = toLookupSlug((await params).slug);
  if (!slug) notFound();
  const page = await findPublicPage(slug);
  if (!page) notFound();
  // An address given up in the last 30 days. Temporary, not permanent: when the hold ends the
  // address can belong to someone else, and browsers must not remember this redirect.
  if (page.kind === 'redirect') redirect(getPublicPortfolioRoute(page.slug));

  return <PublicPortfolio slug={slug} page={page} />;
}
