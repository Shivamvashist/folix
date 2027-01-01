import { toPublicContent } from '@folix/schema';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { hasContact } from '@/components/public/has-contact';
import { PublicPageFooter } from '@/components/public/public-page-footer';
import { PublicTemplate } from '@/components/public/public-template';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { parseStoredPortfolio } from '@/server/portfolio/parse-stored';
import { findMyPortfolio } from '@/server/portfolio/portfolio-data';
import { getMyAccess } from '@/server/premium/access';
import { listOffTemplateIds, toWorn } from '@/server/templates/template-availability';

export const metadata: Metadata = {
  title: 'Preview',
  robots: { index: false, follow: false },
};

type PreviewPageProps = PageProps<'/preview/[portfolioId]'>;

/**
 * The saved draft, laid out exactly like the public page (`[slug]/page.tsx`): keep the two in
 * step. Only the owner can open it. The editor shows it in a frame, which is why it sits
 * outside /app and its header. Visits are not counted here.
 */
export default function PortfolioPreviewPage({ params }: PreviewPageProps) {
  return (
    <Suspense
      fallback={<div aria-busy="true" aria-label="Opening your page" className="flex-1 bg-background" />}
    >
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: Pick<PreviewPageProps, 'params'>) {
  const { portfolioId } = await params;
  const portfolio = await findMyPortfolio(portfolioId);
  if (!portfolio) notFound();

  const stored = parseStoredPortfolio({
    content: portfolio.draftContent,
    templateId: portfolio.templateId,
    theme: portfolio.theme,
  });
  if (!stored) {
    console.error('[preview] draft could not be read', { portfolioId: portfolio.id });
    throw new Error('This portfolio could not be opened.');
  }

  const content = toPublicContent(stored.content);
  const { isPremium } = await getMyAccess();
  return (
    <>
      <main id="main" className={`grid flex-1 ${TEMPLATE_FONT_CLASS}`}>
        <PublicTemplate
          templateId={toWorn(stored, await listOffTemplateIds()).templateId}
          content={content}
          theme={stored.theme}
          messagesTo={portfolio.acceptsMessages ? 'draft' : null}
        />
      </main>
      {/* Shown for the full picture, but its links need a published page. */}
      <div inert>
        <PublicPageFooter
          slug={portfolio.slug ?? portfolio.id}
          ownerName={stored.content.basics.name}
          hasMessageLink={portfolio.acceptsMessages && !hasContact(content)}
          hidesBadge={portfolio.hidesBadge && isPremium}
        />
      </div>
    </>
  );
}
