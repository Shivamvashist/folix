import { normalizeSlug, SLUG_PATTERN } from '@folix/schema';
import { getTemplate, STATIC_UI } from '@folix/templates';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { JsonLd } from '@/components/shared/json-ld';
import { getPublicPortfolioRoute } from '@/config/routes';
import { SITE } from '@/config/site';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { findPublicPortfolio } from '@/server/portfolio/portfolio-data';

type PublicPageProps = PageProps<'/[slug]'>;

/** Only well-formed slugs reach the database. Everything else is a 404 straight away. */
function toLookupSlug(raw: string): string | null {
  const slug = normalizeSlug(decodeURIComponent(raw));
  return SLUG_PATTERN.test(slug) ? slug : null;
}

export async function generateMetadata({ params }: PublicPageProps): Promise<Metadata> {
  const slug = toLookupSlug((await params).slug);
  const portfolio = slug ? await findPublicPortfolio(slug) : null;
  if (!slug || !portfolio) return { title: 'Not found', robots: { index: false } };

  const { basics } = portfolio.snapshot.content;
  const title = basics.role ? `${basics.name}, ${basics.role}` : basics.name;
  const description = basics.headline.text || basics.bio.text.slice(0, 160);
  return {
    // The owner's name is the brand on their own page.
    title: { absolute: title },
    description,
    alternates: { canonical: getPublicPortfolioRoute(slug) },
    robots: portfolio.isSearchHidden ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: 'profile', title, description, url: getPublicPortfolioRoute(slug) },
    twitter: { card: 'summary', title, description },
  };
}

export default function PublicPortfolioPage({ params }: PublicPageProps) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <PublicPortfolio params={params} />
    </Suspense>
  );
}

async function PublicPortfolio({ params }: Pick<PublicPageProps, 'params'>) {
  const slug = toLookupSlug((await params).slug);
  if (!slug) notFound();
  const portfolio = await findPublicPortfolio(slug);
  if (!portfolio) notFound();

  const { content, templateId, theme } = portfolio.snapshot;
  const template = getTemplate(templateId);
  const { basics } = content;
  const sameAs = basics.links.map((link) => link.url).filter((url) => /^https?:\/\//.test(url));

  return (
    <main id="main" className={`flex-1 ${TEMPLATE_FONT_CLASS}`}>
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
      <template.Component content={content} theme={theme} ui={STATIC_UI} />
    </main>
  );
}
