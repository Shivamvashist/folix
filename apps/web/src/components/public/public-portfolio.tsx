import { toPublicContent } from '@folix/schema';

import { hasContact } from '@/components/public/has-contact';
import { PublicPageFooter } from '@/components/public/public-page-footer';
import { PublicTemplate } from '@/components/public/public-template';
import { ViewBeacon } from '@/components/public/view-beacon';
import { JsonLd } from '@/components/shared/json-ld';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { getMainUrl, type ShownPage } from '@/server/portfolio/public-metadata';

type PublicPortfolioProps = {
  slug: string;
  page: ShownPage;
  /** Put before links to Folix: nothing at our own address, the whole address everywhere else. */
  site?: string;
};

/** A published portfolio as visitors get it, at whichever address they came to. */
export function PublicPortfolio({ slug, page, site = '' }: PublicPortfolioProps) {
  const { content, templateId, theme } = page.snapshot;
  const publicContent = toPublicContent(content);
  const { basics } = publicContent;
  const sameAs = basics.links.map((link) => link.url).filter((url) => /^https?:\/\//.test(url));

  return (
    <>
      <main id="main" className={`grid flex-1 ${TEMPLATE_FONT_CLASS}`}>
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'ProfilePage',
            url: getMainUrl(slug, page),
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
        <PublicTemplate
          templateId={templateId}
          content={publicContent}
          theme={theme}
          messagesTo={page.acceptsMessages ? { slug, site } : null}
        />
      </main>
      <PublicPageFooter
        slug={slug}
        site={site}
        ownerName={basics.name}
        hasMessageLink={page.acceptsMessages && !hasContact(publicContent)}
        hidesBadge={page.hidesBadge}
      />
      <ViewBeacon slug={slug} />
    </>
  );
}
