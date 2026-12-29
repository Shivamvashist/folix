'use client';

import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';

import { ViewsChart } from '@/components/dashboard/views-chart';
import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';
import type { DashboardPage } from '@/server/engagement/dashboard-data';

const NUMBER = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** The name a page goes by in the filter: its address when it has one. */
function pageName(page: DashboardPage): string {
  return page.slug ? `/${page.slug}` : `${page.label} (draft)`;
}

/**
 * Visits: a filter for which page, two figures (the last 30 days against the 30 before, and
 * all time) and the daily chart. The figures and the chart follow the filter together.
 */
export function ViewsPanel({ days, pages }: { days: string[]; pages: DashboardPage[] }) {
  const [selected, setSelected] = useState<string>('all');
  const shown = selected === 'all' ? pages : pages.filter((page) => page.id === selected);
  const daily = days.map((_, index) => sum(shown.map((page) => page.daily[index] ?? 0)));
  const recent = sum(daily);
  const previous = sum(shown.map((page) => page.previousPeriodViews));
  const allTime = sum(shown.map((page) => page.totalViews));
  const change = previous === 0 ? null : Math.round(((recent - previous) / previous) * 100);
  const hasPublished = pages.some((page) => page.isPublished);

  return (
    <div className="rounded-3xl border border-border bg-card p-6 sm:p-7">
      {pages.length > 1 ? (
        <div
          role="radiogroup"
          onKeyDown={moveInRadioGroup}
          aria-label="Page"
          className="mb-6 flex flex-wrap gap-1.5"
        >
          {[
            { id: 'all', name: 'All pages' },
            ...pages.map((page) => ({ id: page.id, name: pageName(page) })),
          ].map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected === option.id}
              tabIndex={selected === option.id ? 0 : -1}
              onClick={() => setSelected(option.id)}
              className={cn(
                'h-9 rounded-full px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                selected === option.id
                  ? 'bg-foreground text-background'
                  : 'border border-border text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              {option.name}
            </button>
          ))}
        </div>
      ) : null}

      <dl className="grid grid-cols-2 gap-6 sm:max-w-md">
        <div>
          <dt className="text-sm text-muted-foreground">Visits, last 30 days</dt>
          <dd className="mt-1 font-display text-4xl font-semibold tracking-tight tabular-nums">
            {NUMBER.format(recent)}
          </dd>
          {change !== null ? (
            <dd
              className={cn(
                'mt-1 flex items-center gap-1 text-sm',
                change >= 0 ? 'text-success' : 'text-destructive',
              )}
            >
              {change >= 0 ? (
                <ArrowUpRight aria-hidden="true" className="size-4" />
              ) : (
                <ArrowDownRight aria-hidden="true" className="size-4" />
              )}
              {change >= 0 ? 'Up' : 'Down'} {Math.abs(change)}%{' '}
              <span className="text-muted-foreground">vs the 30 days before</span>
            </dd>
          ) : null}
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Visits, all time</dt>
          <dd className="mt-1 font-display text-4xl font-semibold tracking-tight tabular-nums">
            {NUMBER.format(allTime)}
          </dd>
        </div>
      </dl>

      <ViewsChart days={days} values={daily} />

      <p className="mt-4 text-xs text-muted-foreground">
        {hasPublished
          ? 'A visit is one person opening your page, counted once per browser session. Your own visits and search engine bots are not counted.'
          : 'Publish a portfolio and its visits will show here.'}
      </p>
    </div>
  );
}
