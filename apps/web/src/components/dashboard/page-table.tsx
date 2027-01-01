'use client';

import { ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

import { CopyButton } from '@/components/shared/copy-button';
import { Panel } from '@/components/shared/panel';
import { StatusPill } from '@/components/shared/status-pill';
import { buttonVariants } from '@/components/ui/button';
import { getPortfolioEditorRoute } from '@/config/routes';
import { useOverview } from '@/hooks/use-app-data';
import { type ActivityRange, sum } from '@/lib/activity';
import { formatCount, plural } from '@/lib/format';
import { getPageAddress } from '@/lib/page-address';
import type { PageActivity } from '@/server/engagement/activity-data';

const ACTION = buttonVariants({ variant: 'ghost', size: 'sm' });

/** Every page beside the others: how many came, how many wrote, and what to do with it. */
export function PageTable({ pages, range }: { pages: readonly PageActivity[]; range: ActivityRange }) {
  const { portfolios } = useOverview();
  const rows = pages.map((page) => ({
    page,
    address: page.slug
      ? getPageAddress(page.slug, portfolios.find(({ id }) => id === page.id)?.ownHost ?? null)
      : null,
    visits: sum(page.views.slice(-range)),
    messages: sum(page.messages.slice(-range)),
  }));
  const most = Math.max(1, ...rows.map((row) => row.visits));

  return (
    <Panel className="p-0 sm:p-0">
      <h2 className="px-5 pt-5 font-display text-xl font-semibold tracking-tight sm:px-6">Your pages</h2>
      <ul className="mt-3 divide-y divide-border border-t border-border">
        {rows.map(({ page, address, visits, messages }) => (
          <li
            key={page.id}
            className="grid items-center gap-x-6 gap-y-3 px-5 py-4 sm:px-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.6fr)_auto]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{page.label}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {address?.label ?? 'No address yet'}
                </p>
              </div>
              <StatusPill state={page.state} />
            </div>

            <div>
              <p className="flex justify-between gap-3 text-sm tabular-nums">
                <span className="font-medium">{plural(visits, 'visit')}</span>
                <span className="text-muted-foreground">
                  {plural(messages, 'message')}, {formatCount(page.totalViews)} visits of all time
                </span>
              </p>
              <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full origin-left rounded-full bg-chart transition-transform duration-500 ease-out-expo"
                  style={{ transform: `scaleX(${visits / most})` }}
                />
              </div>
            </div>

            <div className="-ml-3 flex flex-wrap items-center lg:ml-0 lg:justify-end">
              {page.state === 'live' && address ? (
                <>
                  <CopyButton text={address.href} label="Copy link" />
                  <a href={address.href} target="_blank" rel="noopener noreferrer" className={ACTION}>
                    <ArrowUpRight aria-hidden="true" />
                    Visit
                  </a>
                </>
              ) : null}
              <Link href={getPortfolioEditorRoute(page.id)} className={ACTION}>
                <ArrowRight aria-hidden="true" />
                Open
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
