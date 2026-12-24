import type { PortfolioSummary } from '@folix/db';
import { MAX_PORTFOLIOS_PER_USER } from '@folix/schema';
import { getTemplate } from '@folix/templates';
import { ArrowRight, ArrowUpRight, PenLine, Plus } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

import { IconTile } from '@/components/shared/icon-tile';
import { LinkButton } from '@/components/shared/link-button';
import { Highlight } from '@/components/shared/marks';
import { PageHeader, SectionHeader } from '@/components/shared/page-header';
import { Panel } from '@/components/shared/panel';
import { getPortfolioEditorRoute, getPublicPortfolioRoute, ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';
import { requireUser } from '@/server/auth/session';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const [user, portfolios] = await Promise.all([requireUser(), listMyPortfolios()]);
  const firstName = user.name.trim().split(/\s+/)[0] ?? '';
  const emptySlots = Math.max(0, MAX_PORTFOLIOS_PER_USER - portfolios.length);
  const canCreate = emptySlots > 0;

  return (
    <>
      <PageHeader
        eyebrow="Portfolios"
        title={
          firstName ? (
            <>
              Hello, <Highlight>{firstName}.</Highlight>
            </>
          ) : (
            <>
              Hello <Highlight>there.</Highlight>
            </>
          )
        }
        description={
          portfolios.length === 0
            ? 'Let us build your first portfolio. It takes a few minutes.'
            : 'Pick up where you left off, or start another for a different audience.'
        }
        actions={
          canCreate ? (
            <LinkButton href={ROUTES.newPortfolio} variant="brand">
              <Plus aria-hidden="true" />
              New portfolio
            </LinkButton>
          ) : null
        }
      />

      {!firstName ? (
        <p className="mt-6 text-sm text-muted-foreground">
          Add your name in{' '}
          <Link href={ROUTES.settings} className="font-medium text-foreground underline underline-offset-4">
            settings
          </Link>{' '}
          so we can greet you properly.
        </p>
      ) : null}

      <section aria-labelledby="portfolios-title" className="mt-14">
        <SectionHeader
          id="portfolios-title"
          title="Your portfolios"
          meta={`${portfolios.length} of ${MAX_PORTFOLIOS_PER_USER} used`}
        />

        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {portfolios.map((portfolio) => (
            <li key={portfolio.id}>
              <PortfolioCard portfolio={portfolio} />
            </li>
          ))}
          {Array.from({ length: emptySlots }, (_, index) => (
            <li key={`empty-${index}`}>
              <Link
                href={ROUTES.newPortfolio}
                className="group block h-full rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Panel
                  tone="dashed"
                  className="flex h-full min-h-64 flex-col justify-between transition-colors group-hover:border-foreground/40 group-hover:bg-card"
                >
                  <IconTile
                    icon={Plus}
                    className="transition-colors group-hover:bg-brand group-hover:text-brand-foreground"
                  />
                  <div>
                    <p className="font-display text-xl font-semibold tracking-tight">
                      {portfolios.length === 0 && index === 0
                        ? 'Create your first portfolio'
                        : 'Add another portfolio'}
                    </p>
                    <p className="mt-1.5 leading-relaxed text-muted-foreground">
                      {portfolios.length === 0 && index === 0
                        ? 'Answer a few questions or upload your CV.'
                        : 'The same you, written for a different audience.'}
                    </p>
                  </div>
                </Panel>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

const DATE_FORMAT = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function PortfolioCard({ portfolio }: { portfolio: PortfolioSummary }) {
  const template = getTemplate(portfolio.templateId);
  const isLive = portfolio.status === 'published' && portfolio.slug;
  const isTakenDown = portfolio.status === 'takenDown';

  return (
    <Panel isInteractive className="relative flex h-full min-h-64 flex-col">
      <div className="flex items-center justify-between gap-3">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
            isLive
              ? 'bg-brand text-brand-foreground'
              : isTakenDown
                ? 'bg-destructive/10 text-destructive'
                : 'bg-muted text-muted-foreground',
          )}
        >
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          {isLive ? 'Live' : isTakenDown ? 'Taken down' : 'Draft'}
        </span>
        <span className="font-mono text-xs text-muted-foreground">{template.name}</span>
      </div>

      <div className="mt-auto pt-10">
        <p className="font-display text-2xl leading-tight font-semibold tracking-tight">
          {portfolio.name || 'Untitled portfolio'}
        </p>
        {portfolio.role ? <p className="mt-1 text-muted-foreground">{portfolio.role}</p> : null}
        <p className="mt-4 font-mono text-xs text-muted-foreground">
          Edited{' '}
          <time dateTime={portfolio.updatedAt.toISOString()}>{DATE_FORMAT.format(portfolio.updatedAt)}</time>
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border pt-5">
        {/* The whole card opens the editor; the live link sits above it. */}
        <Link
          href={getPortfolioEditorRoute(portfolio.id)}
          className="inline-flex items-center gap-2 text-sm font-medium outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
        >
          <PenLine aria-hidden="true" className="size-4" />
          {isTakenDown ? 'See why' : 'Edit'}
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform group-hover:translate-x-0.5"
          />
        </Link>
        {isLive && portfolio.slug ? (
          <a
            href={getPublicPortfolioRoute(portfolio.slug)}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-10 ml-auto inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 font-mono text-xs transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            folix/{portfolio.slug}
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </a>
        ) : null}
      </div>
    </Panel>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your dashboard" className="animate-pulse">
      <div className="h-4 w-24 rounded-full bg-muted" />
      <div className="mt-4 h-14 w-80 max-w-full rounded-2xl bg-muted" />
      <div className="mt-16 grid gap-4 md:grid-cols-2">
        <div className="h-64 rounded-3xl bg-muted" />
        <div className="h-64 rounded-3xl bg-muted" />
      </div>
    </div>
  );
}
