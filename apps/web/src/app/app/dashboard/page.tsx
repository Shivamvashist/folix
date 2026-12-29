import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { Inbox } from '@/components/dashboard/inbox';
import { ViewsPanel } from '@/components/dashboard/views-panel';
import { Highlight } from '@/components/shared/marks';
import { PageHeader, SectionHeader } from '@/components/shared/page-header';
import { ROUTES } from '@/config/routes';
import { requireUser } from '@/server/auth/session';
import { getDashboardData } from '@/server/engagement/dashboard-data';

export const metadata: Metadata = { title: 'Dashboard' };

/** How the owner's pages are doing: visits per page and the messages visitors sent. */
export default function DashboardPage() {
  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title={
          <>
            Who is <Highlight>looking.</Highlight>
          </>
        }
        description="Visits to your published pages, and messages visitors sent you from them."
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </>
  );
}

async function DashboardContent() {
  await requireUser(ROUTES.dashboard);
  const data = await getDashboardData();

  if (data.pages.length === 0) {
    return (
      <div className="mt-14 rounded-3xl border border-dashed border-input p-10 text-center">
        <p className="font-display text-2xl font-semibold tracking-tight">Nothing to show yet</p>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">
          Make a portfolio and publish it. Its visits and messages will show here.
        </p>
        <Link
          href={ROUTES.newPortfolio}
          className="mt-6 inline-block font-medium underline underline-offset-4"
        >
          Make a portfolio
        </Link>
      </div>
    );
  }

  return (
    <>
      <section aria-labelledby="visits-title" className="mt-14">
        <SectionHeader id="visits-title" title="Visits" meta="UTC days" />
        <div className="mt-5">
          <ViewsPanel days={data.days} pages={data.pages} />
        </div>
      </section>

      <section aria-labelledby="messages-title" className="mt-14">
        <SectionHeader
          id="messages-title"
          title="Messages"
          meta={data.unreadCount === 1 ? '1 unread' : `${data.unreadCount} unread`}
        />
        <div className="mt-5">
          <Inbox inbox={data.inbox} archived={data.archived} unreadCount={data.unreadCount} />
        </div>
      </section>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your dashboard" className="mt-14 animate-pulse space-y-14">
      <div className="h-[26rem] rounded-3xl bg-muted" />
      <div className="h-64 rounded-3xl bg-muted" />
    </div>
  );
}
