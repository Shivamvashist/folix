'use client';

import { FREE_LIMITS, getLimits } from '@folix/schema';
import { Plus } from 'lucide-react';
import Link from 'next/link';

import { PortfolioCard } from '@/components/portfolios/portfolio-card';
import { MorePortfolios } from '@/components/premium/more-portfolios';
import { IconTile } from '@/components/shared/icon-tile';
import { LinkButton } from '@/components/shared/link-button';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { Panel } from '@/components/shared/panel';
import { ROUTES } from '@/config/routes';
import { useOverview, usePulse } from '@/hooks/use-app-data';
import { sum } from '@/lib/activity';

/** How far back the figures on a card look, in days. */
const RECENT = 30;

/** The signed-in person's portfolios, and room for the next one. */
export function PortfoliosScreen() {
  const { firstName, portfolios, offTemplates, access } = useOverview();
  const { activity } = usePulse().pulse;
  const { isPremium } = access;
  const { portfolios: limit } = getLimits(isPremium);
  const hasRoom = portfolios.length < limit;
  // Two places to begin with. After that one at a time, or a pass would greet people with eight empty tiles.
  const emptySlots = hasRoom ? Math.max(1, FREE_LIMITS.portfolios - portfolios.length) : 0;
  const activityOf = new Map(activity.pages.map((page) => [page.id, page]));

  return (
    <>
      <PageHeader
        title={
          <>
            Hello{firstName ? ',' : ''} <Highlight>{firstName || 'there'}.</Highlight>
          </>
        }
        description={
          portfolios.length === 0
            ? 'Let us build your first portfolio. It takes a few minutes.'
            : 'Pick up where you left off, or start another for a different audience.'
        }
        actions={
          <>
            <p className="text-sm text-muted-foreground">
              {portfolios.length} of {Math.max(limit, portfolios.length)} portfolios
            </p>
            {/* From the tablet up it is in the sidebar. */}
            {hasRoom ? (
              <LinkButton href={ROUTES.newPortfolio} variant="brand" className="md:hidden">
                <Plus aria-hidden="true" />
                New portfolio
              </LinkButton>
            ) : null}
          </>
        }
      />

      {!firstName ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Add your name in{' '}
          <Link href={ROUTES.settings} className="font-medium text-foreground underline underline-offset-4">
            settings
          </Link>{' '}
          so we can greet you properly.
        </p>
      ) : null}

      <ul
        aria-label="Your portfolios"
        className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3 2xl:gap-6"
      >
        {portfolios.map((portfolio) => {
          const page = activityOf.get(portfolio.id);
          return (
            <li key={portfolio.id} className="min-w-0">
              <PortfolioCard
                portfolio={portfolio}
                isTemplateOff={offTemplates.includes(portfolio.templateId)}
                visits={sum(page?.views.slice(-RECENT) ?? [])}
                messages={sum(page?.messages.slice(-RECENT) ?? [])}
              />
            </li>
          );
        })}
        {Array.from({ length: emptySlots }, (_, index) => (
          <li key={`empty-${index}`} className="min-w-0">
            <EmptySlot isFirst={portfolios.length === 0 && index === 0} />
          </li>
        ))}
        {!hasRoom && !isPremium ? (
          <li className="min-w-0 lg:max-2xl:col-span-2">
            <MorePortfolios />
          </li>
        ) : null}
      </ul>
    </>
  );
}

function EmptySlot({ isFirst }: { isFirst: boolean }) {
  return (
    <Link
      href={ROUTES.newPortfolio}
      className="group block h-full rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Panel
        tone="dashed"
        className="flex h-full min-h-56 flex-col items-center justify-center text-center transition-colors duration-300 group-hover:border-foreground/40 group-hover:bg-card lg:min-h-96"
      >
        <IconTile
          icon={Plus}
          tone={isFirst ? 'brand' : 'muted'}
          className="group-hover:bg-brand group-hover:text-brand-foreground"
        />
        <p className="mt-5 font-display text-xl font-semibold tracking-tight">
          {isFirst ? 'Create your first portfolio' : 'Add another portfolio'}
        </p>
        <p className="mt-1.5 max-w-xs text-muted-foreground">
          {isFirst
            ? 'Upload your CV or answer a few questions.'
            : 'The same you, written for a different audience.'}
        </p>
      </Panel>
    </Link>
  );
}
