import { listPublishedSlugs } from '@folix/db';
import { normalizeSlug, SLUG_PATTERN, toPublicContent } from '@folix/schema';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { PublicPageFooter } from '@/components/public/public-page-footer';
import { PublicTemplate } from '@/components/public/public-template';
import { ViewBeacon } from '@/components/public/view-beacon';
import { JsonLd } from '@/components/shared/json-ld';
import { getPublicPortfolioRoute } from '@/config/routes';
import { SITE } from '@/config/site';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { db } from '@/server/db';
import { findPublicPage } from '@/server/portfolio/portfolio-data';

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

/** Only well-formed slugs reach the database. Everything else is a 404 straight away. */
function toLookupSlug(raw: string): string | null {
  const slug = normalizeSlug(decodeURIComponent(raw));
  return SLUG_PATTERN.test(slug) ? slug : null;
}

export async function generateMetadata({ params }: PublicPageProps): Promise<Metadata> {
  const slug = toLookupSlug((await params).slug);
  const page = slug ? await findPublicPage(slug) : null;
  if (!slug || page?.kind !== 'portfolio') return { title: 'Not found', robots: { index: false } };

  const { basics } = page.snapshot.content;
  const title = basics.role ? `${basics.name}, ${basics.role}` : basics.name;
  const description = basics.headline.text || basics.bio.text.slice(0, 160);
  return {
    // The owner's name is the brand on their own page.
    title: { absolute: title },
    description,
    alternates: { canonical: getPublicPortfolioRoute(slug) },
    robots: page.isSearchHidden ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: 'profile', title, description, url: getPublicPortfolioRoute(slug) },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/**
 * Sample addresses for the build. Providing them lets the page read its address before
 * anything streams, so a missing page answers with a real 404 and an old address with a real
 * 307, which search engines need. Other addresses render on their first visit and are cached
 * under the same tags, so publishing refreshes them.
 */
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  try {
    const published = await listPublishedSlugs(db);
    if (published.length > 0) return published.slice(0, 50).map(({ slug }) => ({ slug }));
  } catch (error) {
    console.error('[public page] could not list addresses for the build', error);
  }
  // The build needs at least one sample. A free address renders the not-found page.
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

  const { content, templateId, theme } = page.snapshot;
  const { basics } = content;
  const sameAs = basics.links.map((link) => link.url).filter((url) => /^https?:\/\//.test(url));

  return (
    <>
      <main id="main" className={`grid flex-1 ${TEMPLATE_FONT_CLASS}`}>
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'ProfilePage',
            url: `${SITE.url}${getPublicPortfolioRoute(slug)}`,
            mainEntity: {
              '@type': 'Person',
              name: basics.name,
              jobTitle: basics.role || undefined,
              description: basics.headline.text || undefined,
              address: basics.location
                ? { '@type': 'PostalAddress', addressLocality: basics.location }
                : undefined,
              sameAs: sameAs.length > 0 ? sameAs : undefined,
            },
          }}
        />
        <PublicTemplate templateId={templateId} content={toPublicContent(content)} theme={theme} />
      </main>
      <PublicPageFooter slug={slug} ownerName={basics.name} acceptsMessages={page.acceptsMessages} />
      <ViewBeacon slug={slug} />
    </>
  );
}
