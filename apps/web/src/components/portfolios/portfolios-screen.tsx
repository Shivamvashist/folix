'use client';

import { getLimits } from '@folix/schema';
import { FileUp, type LucideIcon, PenLine, Plus } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';

import { PortfolioCard } from '@/components/portfolios/portfolio-card';
import { MorePortfolios } from '@/components/premium/more-portfolios';
import { IconTile } from '@/components/shared/icon-tile';
import { LinkButton } from '@/components/shared/link-button';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { Panel } from '@/components/shared/panel';
import { IS_PREMIUM_ON } from '@/config/premium';
import { ROUTES } from '@/config/routes';
import { useOverview, usePulse } from '@/hooks/use-app-data';
import { sum } from '@/lib/activity';
import { cn } from '@/lib/utils';

/** What a newcomer sees in place of pages: both ways in, without a screen in between. */
const WAYS_TO_BEGIN: readonly StartTileProps[] = [
  {
    href: ROUTES.cvUpload,
    icon: FileUp,
    title: 'Start from your CV',
    line: 'We read it and ask only for what is missing.',
    isBrand: true,
  },
  {
    href: ROUTES.quickForm,
    icon: PenLine,
    title: 'Answer a few questions',
    line: 'No CV needed. Three of them are enough.',
  },
];

/** How far back the figures on a card look, in days. */
const RECENT = 30;

/** The signed-in person's portfolios, and room for the next one. */
export function PortfoliosScreen() {
  const { firstName, portfolios, offTemplates, access } = useOverview();
  const { activity } = usePulse().pulse;
  const { isPremium } = access;
  const { portfolios: limit } = getLimits(isPremium);
  const hasRoom = portfolios.length < limit;
  const isNew = portfolios.length === 0;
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
          isNew
            ? 'Let us build your first portfolio. Pick how to begin: it takes a few minutes either way.'
            : 'Pick up where you left off, or start another for a different audience.'
        }
        actions={
          <>
            {isNew ? null : (
              <p className="text-sm text-muted-foreground">
                {portfolios.length} of {Math.max(limit, portfolios.length)} portfolios
              </p>
            )}
            {/* From the tablet up it is in the sidebar. */}
            {hasRoom && !isNew ? (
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
        aria-label={isNew ? 'Ways to begin' : 'Your portfolios'}
        className={cn('mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:gap-6', !isNew && '2xl:grid-cols-3')}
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
        {isNew ? (
          WAYS_TO_BEGIN.map((way) => (
            <li key={way.href} className="min-w-0">
              <StartTile {...way} />
            </li>
          ))
        ) : hasRoom ? (
          <li className="min-w-0">
            <StartTile
              href={ROUTES.newPortfolio}
              icon={Plus}
              title="Add another portfolio"
              line="The same you, written for a different audience."
            />
          </li>
        ) : null}
        {IS_PREMIUM_ON && !hasRoom && !isPremium ? (
          <li className="min-w-0 lg:max-2xl:col-span-2">
            <MorePortfolios />
          </li>
        ) : null}
      </ul>
    </>
  );
}

type StartTileProps = {
  href: Route;
  icon: LucideIcon;
  title: string;
  line: string;
  /** The way we would take. */
  isBrand?: boolean;
};

/** A place for a page that is not there yet, and a way to fill it. */
function StartTile({ href, icon, title, line, isBrand = false }: StartTileProps) {
  return (
    <Link
      href={href}
      className="group block h-full rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Panel
        tone="dashed"
        className="flex h-full min-h-56 flex-col items-center justify-center text-center transition-colors duration-300 group-hover:border-foreground/40 group-hover:bg-card lg:min-h-96"
      >
        <IconTile
          icon={icon}
          tone={isBrand ? 'brand' : 'muted'}
          className="group-hover:bg-brand group-hover:text-brand-foreground"
        />
        <p className="mt-5 font-display text-xl font-semibold tracking-tight">{title}</p>
        <p className="mt-1.5 max-w-xs text-muted-foreground">{line}</p>
      </Panel>
    </Link>
  );
}
