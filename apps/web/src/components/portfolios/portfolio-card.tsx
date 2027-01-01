import { DEFAULT_TEMPLATE_ID } from '@folix/schema';
import { getTemplate } from '@folix/templates';
import { ArrowRight, ArrowUpRight, PencilLine } from 'lucide-react';
import Link from 'next/link';

import { PagePeek } from '@/components/portfolios/page-peek';
import { CopyButton } from '@/components/shared/copy-button';
import { Panel } from '@/components/shared/panel';
import { StatusPill } from '@/components/shared/status-pill';
import { UnpublishedDot } from '@/components/shared/unpublished-dot';
import { buttonVariants } from '@/components/ui/button';
import { getPortfolioEditRoute, getPortfolioEditorRoute } from '@/config/routes';
import type { PortfolioItem } from '@/lib/app-data';
import { formatCount, formatShortDay } from '@/lib/format';
import { getPageState } from '@/lib/page-state';
import { getPageAddress, type PageAddress } from '@/lib/page-address';
import { cn } from '@/lib/utils';

type PortfolioCardProps = {
  portfolio: PortfolioItem;
  /** An admin has switched its template off, so it wears the fallback. */
  isTemplateOff: boolean;
  /** In the last 30 days. */
  visits: number;
  messages: number;
};

/**
 * One portfolio, from the top: how it looks and whether people can see it, whose it is, where it lives,
 * and how it is doing. Pressing the card looks at it. Edit goes straight to work.
 */
export function PortfolioCard({ portfolio, isTemplateOff, visits, messages }: PortfolioCardProps) {
  const state = getPageState(portfolio);
  const name = portfolio.name || 'Untitled portfolio';
  const template = getTemplate(portfolio.templateId).name;
  const fallback = getTemplate(DEFAULT_TEMPLATE_ID).name;

  return (
    <Panel className="group relative flex h-full flex-col p-2 transition-[border-color,box-shadow] duration-300 hover:border-foreground/25 hover:shadow-lift sm:p-2">
      <div className="relative overflow-clip rounded-[1.375rem] border border-border">
        <PagePeek
          key={portfolio.updatedAt}
          portfolioId={portfolio.id}
          className="transition-transform duration-700 ease-out-expo group-hover:scale-[1.02] motion-reduce:transition-none"
        />
        {/* On the picture, and readable over any of them. */}
        <div className="absolute inset-x-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-background shadow-soft">
            <StatusPill state={state} />
          </span>
          {portfolio.hasUnpublishedChanges ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-xs font-semibold shadow-soft">
              <UnpublishedDot className="size-2" />
              Edits not live yet
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-xl leading-tight font-semibold tracking-tight">
              {/* The whole card opens the portfolio. The buttons sit above it. */}
              <Link
                href={getPortfolioEditorRoute(portfolio.id)}
                className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
              >
                {name}
              </Link>
            </h3>
            {portfolio.role ? (
              <p className="mt-0.5 truncate text-sm text-muted-foreground">{portfolio.role}</p>
            ) : null}
          </div>
          <Link
            href={getPortfolioEditRoute(portfolio.id)}
            className={cn(buttonVariants(), 'group/edit relative z-10')}
          >
            {state === 'takenDown' ? (
              <>
                See why
                <ArrowRight aria-hidden="true" />
              </>
            ) : (
              <>
                <PencilLine
                  aria-hidden="true"
                  className="transition-transform duration-300 ease-out-expo group-hover/edit:-rotate-12"
                />
                Edit
              </>
            )}
            <span className="sr-only">{name}</span>
          </Link>
        </div>

        <Address
          page={state === 'live' && portfolio.slug ? getPageAddress(portfolio.slug, portfolio.ownHost) : null}
          isTakenDown={state === 'takenDown'}
        />

        {isTemplateOff ? (
          <p className="mt-3 text-sm text-pretty">
            <span className="font-medium">{template} is away for now.</span> This page wears {fallback}{' '}
            meanwhile.
          </p>
        ) : null}

        <dl className="mt-auto flex divide-x divide-border pt-4">
          {state === 'live' ? (
            <>
              <Fact label="visits, 30 days" value={formatCount(visits)} />
              <Fact label={messages === 1 ? 'message' : 'messages'} value={formatCount(messages)} />
            </>
          ) : null}
          <Fact
            label={`edited ${formatShortDay(portfolio.updatedAt)}`}
            value={isTemplateOff ? fallback : template}
          />
        </dl>
      </div>
    </Panel>
  );
}

/** Where the page lives, to open and to pass on. A page that is not public says so in the same place. */
function Address({ page, isTakenDown }: { page: PageAddress | null; isTakenDown: boolean }) {
  if (page === null) {
    return (
      <p className="mt-4 flex h-11 items-center rounded-2xl border border-dashed border-input px-4 text-sm text-muted-foreground">
        <span className="truncate">
          {isTakenDown ? 'Nobody can see this page now' : 'Not online yet. Publish it from Edit'}
        </span>
      </p>
    );
  }
  return (
    <div className="relative z-10 mt-4 flex h-11 items-center rounded-2xl bg-muted pl-4">
      <a
        href={page.href}
        target="_blank"
        rel="noopener noreferrer"
        className="group/open flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-xl text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="truncate font-mono text-[0.8125rem]">
          {page.label.startsWith('folix/') ? <span className="text-muted-foreground">folix/</span> : null}
          {page.label.replace(/^folix\//, '')}
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-300 ease-out-expo group-hover/open:translate-x-0.5 group-hover/open:-translate-y-0.5 group-hover/open:text-foreground"
        />
        <span className="sr-only">, open the page</span>
      </a>
      <CopyButton text={page.href} label="Copy link" isIconOnly />
    </div>
  );
}

/** One figure with its words below it, as wide as the ones beside it. */
function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col-reverse justify-end px-3 first:pl-0 last:pr-0 sm:px-4">
      <dt className="truncate text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-base font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
