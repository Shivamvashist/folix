import type { Metadata } from 'next';

import { SignedInOnly } from '@/components/app/signed-in-only';
import { DashboardScreen } from '@/components/dashboard/dashboard-screen';
import { AppDataBoundary } from '@/components/providers/app-data';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { ROUTES } from '@/config/routes';

export const metadata: Metadata = { title: 'Dashboard' };

/** How the owner's pages are doing: visits, messages and one page against the other. */
export default function DashboardPage() {
  return (
    <>
      <SignedInOnly returnTo={ROUTES.dashboard} />
      <PageHeader
        title={
          <>
            Who is <Highlight>looking.</Highlight>
          </>
        }
        description="Visits to your published pages, and what visitors wrote to you."
      />
      <div className="mt-6">
        <AppDataBoundary fallback={<DashboardSkeleton />}>
          <DashboardScreen />
        </AppDataBoundary>
      </div>
    </>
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
