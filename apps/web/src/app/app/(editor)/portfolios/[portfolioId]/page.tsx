import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BackToPortfolios } from '@/components/editor/back-to-portfolios';
import { EDITOR_GRID } from '@/components/editor/editor-grid';
import { OpenPortfolio } from '@/components/editor/open-portfolio';

export const metadata: Metadata = {
  title: 'Your portfolio',
};

/** A portfolio opens as visitors see it. Editing starts from there. */
export default function PortfolioPage({ params }: PageProps<'/app/portfolios/[portfolioId]'>) {
  return (
    <>
      <BackToPortfolios className="mb-4 lg:hidden" />
      <Suspense fallback={<EditorSkeleton />}>
        <OpenPortfolio params={params} />
      </Suspense>
    </>
  );
}

/** The same places as the editor, so nothing moves when it arrives. */
function EditorSkeleton() {
  return (
    <div aria-busy="true" aria-label="Opening your portfolio" className={EDITOR_GRID}>
      <div className="min-w-0">
        <div className="mb-3 flex h-9 items-center">
          <BackToPortfolios className="hidden lg:inline-flex" />
        </div>
        <div className="h-[calc(100svh-5.25rem)] animate-pulse rounded-3xl bg-muted" />
      </div>
      <div className="hidden h-[calc(100svh-2rem)] animate-pulse rounded-3xl bg-muted lg:block" />
    </div>
  );
}
