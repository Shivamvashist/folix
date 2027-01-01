import type { PortfolioSummary } from '@folix/db';
import { DEFAULT_TEMPLATE_ID } from '@folix/schema';
import { getTemplate } from '@folix/templates';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

import { PagePeek } from '@/components/portfolios/page-peek';
import { CopyButton } from '@/components/shared/copy-button';
import { Panel } from '@/components/shared/panel';
import { StatusPill } from '@/components/shared/status-pill';
import { UnpublishedDot } from '@/components/shared/unpublished-dot';
import { buttonVariants } from '@/components/ui/button';
import { getPortfolioEditorRoute, getPublicPortfolioRoute } from '@/config/routes';
import { formatDay, plural } from '@/lib/format';
import { getPageState } from '@/lib/page-state';
import { cn } from '@/lib/utils';

type PortfolioCardProps = {
  portfolio: PortfolioSummary;
  /** An admin has switched its template off, so it wears the fallback. */
  isTemplateOff: boolean;
  /** In the last 30 days. */
  visits: number;
  messages: number;
};

/** One portfolio: how it looks, whether people can see it, how it is doing, and the ways into it. */
export function PortfolioCard({ portfolio, isTemplateOff, visits, messages }: PortfolioCardProps) {
  const state = getPageState(portfolio);
  const publicRoute = state === 'live' && portfolio.slug ? getPublicPortfolioRoute(portfolio.slug) : null;

  const template = getTemplate(portfolio.templateId).name;
  const fallback = getTemplate(DEFAULT_TEMPLATE_ID).name;

  return (
    <Panel className="group relative flex h-full flex-col p-2 transition-[border-color,box-shadow] duration-300 hover:border-foreground/25 hover:shadow-lift sm:p-2">
      <PagePeek
        key={portfolio.updatedAt.toISOString()}
        portfolioId={portfolio.id}
        className="rounded-[1.375rem] border border-border"
      />

      <div className="flex flex-1 flex-col px-3 pt-4 pb-2 sm:px-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-xl leading-tight font-semibold tracking-tight wrap-anywhere">
              {/* The whole card opens the portfolio. The other buttons sit above it. */}
              <Link
                href={getPortfolioEditorRoute(portfolio.id)}
                className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
              >
                {portfolio.name || 'Untitled portfolio'}
              </Link>
            </h3>
            {portfolio.role ? (
              <p className="mt-0.5 truncate text-sm text-muted-foreground">{portfolio.role}</p>
            ) : null}
          </div>
          <StatusPill state={state} />
        </div>
        {portfolio.hasUnpublishedChanges ? (
          <p className="mt-2 flex items-center gap-2 text-sm font-medium">
            <UnpublishedDot />
            Edits not live yet
          </p>
        ) : null}

        {isTemplateOff ? (
          <p className="mt-2 text-sm">
            <span className="font-medium">{template} is away for now.</span> This page wears {fallback}{' '}
            meanwhile.
          </p>
        ) : null}

        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {state === 'live' ? (
            <>
              <span>
                <span className="font-medium text-foreground">{plural(visits, 'visit')}</span> in 30 days
              </span>
              <span>{plural(messages, 'message')}</span>
            </>
          ) : null}
          <span>{isTemplateOff ? fallback : template} template</span>
          <span>
            Edited <time dateTime={portfolio.updatedAt.toISOString()}>{formatDay(portfolio.updatedAt)}</time>
          </span>
        </p>

        <div className="mt-auto flex flex-wrap items-center gap-1 pt-4">
          <span
            aria-hidden="true"
            className={cn(buttonVariants({ size: 'sm' }), 'group-hover:bg-primary/85')}
          >
            {state === 'takenDown' ? 'See why' : 'Open'}
            <ArrowRight />
          </span>
          {publicRoute ? (
            <>
              <a
                href={publicRoute}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'relative z-10 min-w-0')}
              >
                <span className="truncate font-mono text-xs">folix{publicRoute}</span>
                <ArrowUpRight aria-hidden="true" />
                <span className="sr-only">, open the page</span>
              </a>
              <CopyButton text={publicRoute} label="Copy link" className="relative z-10" />
            </>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}
