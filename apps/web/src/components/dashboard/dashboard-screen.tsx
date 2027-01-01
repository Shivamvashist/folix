'use client';

import { ActivityBoard } from '@/components/dashboard/activity-board';
import { LatestMessages } from '@/components/dashboard/latest-messages';
import { LinkButton } from '@/components/shared/link-button';
import { Panel } from '@/components/shared/panel';
import { ROUTES } from '@/config/routes';
import { usePulse } from '@/hooks/use-app-data';

/** The figures, or the way to have some. */
export function DashboardScreen() {
  const { activity } = usePulse().pulse;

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
      <LatestMessages />
    </ActivityBoard>
  );
}
