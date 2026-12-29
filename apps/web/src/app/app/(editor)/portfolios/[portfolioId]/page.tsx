import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { BackToPortfolios } from '@/components/editor/back-to-portfolios';
import { EDITOR_GRID } from '@/components/editor/editor-grid';
import { PortfolioEditor } from '@/components/editor/portfolio-editor';
import { getPortfolioEditorRoute } from '@/config/routes';
import { env } from '@/env';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { requireUser } from '@/server/auth/session';
import { parseStoredPortfolio } from '@/server/portfolio/parse-stored';
import {
  findMyPortfolio,
  getMySlugChangesLeft,
  isMyPublishingBlocked,
} from '@/server/portfolio/portfolio-data';

export const metadata: Metadata = {
  title: 'Edit portfolio',
};

export default function EditPortfolioPage({ params }: PageProps<'/app/portfolios/[portfolioId]'>) {
  return (
    <>
      <BackToPortfolios className="mb-4 lg:hidden" />
      <Suspense fallback={<EditorSkeleton />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: Pick<PageProps<'/app/portfolios/[portfolioId]'>, 'params'>) {
  const { portfolioId } = await params;
  await requireUser(getPortfolioEditorRoute(portfolioId));
  const portfolio = await findMyPortfolio(portfolioId);
  if (!portfolio) notFound();

  // Older drafts are upgraded here. One that cannot be read at all is a bug: surface it,
  // never edit it blind.
  const stored = parseStoredPortfolio({
    content: portfolio.draftContent,
    templateId: portfolio.templateId,
    theme: portfolio.theme,
  });
  if (!stored) {
    console.error('[editor] draft could not be read', { portfolioId: portfolio.id });
    throw new Error('This portfolio could not be opened.');
  }

  const [slugChangesLeft, isPublishingBlocked] = await Promise.all([
    getMySlugChangesLeft(),
    isMyPublishingBlocked(),
  ]);
  const live =
    portfolio.status === 'published' && portfolio.publishedSnapshot
      ? parseStoredPortfolio(portfolio.publishedSnapshot)
      : null;

  return (
    <PortfolioEditor
      fontClassName={TEMPLATE_FONT_CLASS}
      portfolio={{
        id: portfolio.id,
        slug: portfolio.slug,
        isPublished: portfolio.status === 'published',
        // Both sides come from the database through the same schema, so their keys are in order.
        isUpToDate: JSON.stringify(live) === JSON.stringify(stored),
        isSearchHidden: portfolio.isSearchHidden,
        acceptsMessages: portfolio.acceptsMessages,
        slugChangesLeft,
        isPublishingBlocked,
        takedown:
          portfolio.status === 'takenDown'
            ? { reason: portfolio.takedownReason, contactEmail: env.CONTACT_EMAIL ?? null }
            : null,
        updatedAt: portfolio.updatedAt.toISOString(),
        ...stored,
      }}
    />
  );
}

/** The same places as the editor, so nothing moves when it arrives. */
function EditorSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the editor" className={EDITOR_GRID}>
      <div className="order-2 min-w-0 lg:order-1">
        <div className="mb-3 flex h-9 items-center">
          <BackToPortfolios className="hidden lg:inline-flex" />
        </div>
        <div className="h-[calc(100svh-9.5rem)] animate-pulse rounded-3xl bg-muted" />
      </div>
      <div className="order-1 animate-pulse space-y-3 lg:order-2">
        <div className="h-14 rounded-3xl bg-muted" />
        <div className="h-11 rounded-full bg-muted" />
        <div className="h-48 rounded-3xl bg-muted" />
        <div className="hidden h-64 rounded-3xl bg-muted lg:block" />
      </div>
    </div>
  );
}
