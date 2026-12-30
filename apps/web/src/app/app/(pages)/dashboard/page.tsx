import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ActivityBoard } from '@/components/dashboard/activity-board';
import { LatestMessages } from '@/components/dashboard/latest-messages';
import { LinkButton } from '@/components/shared/link-button';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { Panel } from '@/components/shared/panel';
import { ROUTES } from '@/config/routes';
import { requireUser } from '@/server/auth/session';
import { getMyActivity } from '@/server/engagement/activity-data';

export const metadata: Metadata = { title: 'Dashboard' };

/** How the owner's pages are doing: visits, messages and one page against the other. */
export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title={
          <>
            Who is <Highlight>looking.</Highlight>
          </>
        }
        description="Visits to your published pages, and what visitors wrote to you."
      />
      <div className="mt-6">
        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard />
        </Suspense>
      </div>
    </>
  );
}

async function Dashboard() {
  await requireUser(ROUTES.dashboard);
  const activity = await getMyActivity();

  if (activity.pages.length === 0) {
    return (
      <Panel tone="dashed" className="flex min-h-96 flex-col items-center justify-center text-center">
        <p className="font-display text-2xl font-semibold tracking-tight">Nothing to show yet</p>
        <p className="mt-2 max-w-md text-muted-foreground">
          Make a portfolio and publish it. Its visits and messages will show here.
        </p>
        <LinkButton href={ROUTES.newPortfolio} variant="brand" className="mt-6">
          Make a portfolio
        </LinkButton>
      </Panel>
    );
  }

  return (
    <ActivityBoard {...activity}>
      <Suspense fallback={<div className="min-h-80 animate-pulse rounded-3xl bg-muted" />}>
        <LatestMessages />
      </Suspense>
    </ActivityBoard>
  );
}

/** The same places as the dashboard, so nothing moves when it arrives. */
function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your dashboard" className="animate-pulse space-y-4">
      <div className="h-11 w-60 rounded-full bg-muted" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[1, 2, 3, 4].map((tile) => (
          <div key={tile} className="h-32 rounded-2xl bg-muted" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_24rem] 2xl:grid-cols-[minmax(0,1fr)_27rem]">
        <div className="h-[28rem] rounded-3xl bg-muted" />
        <div className="h-[28rem] rounded-3xl bg-muted" />
      </div>
    </div>
  );
}
