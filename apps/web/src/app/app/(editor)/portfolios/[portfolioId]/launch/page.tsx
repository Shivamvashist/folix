import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BackToPortfolios } from '@/components/editor/back-to-portfolios';
import { OpenPortfolio } from '@/components/editor/open-portfolio';
import { MachineInside } from '@/components/machine/machine-inside';

export const metadata: Metadata = { title: 'Publish your portfolio' };

/** The last step of making a portfolio. The same screen as its own page, with the launch in front. */
export default function LaunchPage({ params }: PageProps<'/app/portfolios/[portfolioId]/launch'>) {
  return (
    <>
      <BackToPortfolios className="mb-4 lg:hidden" />
      <Suspense fallback={<InsideTheMachine />}>
        <OpenPortfolio params={params} isLaunch />
      </Suspense>
    </>
  );
}

/** The screen before was the inside of the machine, and so is the one after. */
function InsideTheMachine() {
  return (
    <div aria-busy="true" aria-label="Opening your page" className="fixed inset-0 z-50">
      <MachineInside />
    </div>
  );
}
