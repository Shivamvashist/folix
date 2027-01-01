'use client';

import { getLimits } from '@folix/schema';
import { type ReactNode, useState } from 'react';

import { PageTable } from '@/components/dashboard/page-table';
import { StatTile } from '@/components/dashboard/stat-tile';
import { ViewsChart } from '@/components/dashboard/views-chart';
import { Freshness } from '@/components/app/freshness';
import { PremiumMark } from '@/components/premium/premium-mark';
import { usePremium } from '@/components/premium/premium-provider';
import { ChoicePills } from '@/components/shared/choice-pills';
import { Panel } from '@/components/shared/panel';
import { IS_PREMIUM_ON } from '@/config/premium';
import { ACTIVITY_RANGES, type ActivityRange, addDays, sum, summarisePeriod } from '@/lib/activity';
import { formatCount, formatWeekday, plural } from '@/lib/format';
import type { Activity, PageActivity } from '@/server/engagement/activity-data';

const ALL = 'all';

/** The name a page goes by in the filter: its address when it has one. */
const toName = (page: PageActivity) => (page.slug ? `/${page.slug}` : page.label);

type ActivityBoardProps = Activity & {
  /** The latest messages, beside the chart. The filters do not change them. */
  children: ReactNode;
};

/**
 * How the pages are doing. One row of filters, for which page and how far back, and everything
 * below follows them together. All days are here already, so a change needs no waiting.
 */
export function ActivityBoard({ days, pages, children }: ActivityBoardProps) {
  const { isPremium, ask } = usePremium();
  const { statsDays } = getLimits(isPremium);
  const ranges = ACTIVITY_RANGES.filter((days) => IS_PREMIUM_ON || days <= statsDays);
  const [range, setRange] = useState<ActivityRange>(30);
  const [selected, setSelected] = useState<string>(ALL);
  const shown = selected === ALL ? pages : pages.filter((page) => page.id === selected);
  const [views, messages] = (['views', 'messages'] as const).map((key) =>
    summarisePeriod(
      addDays(
        shown.map((page) => page[key]),
        days.length,
      ),
      range,
    ),
  ) as [ReturnType<typeof summarisePeriod>, ReturnType<typeof summarisePeriod>];
  const shownDays = days.slice(-range);
  const before = `vs the ${range} days before`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
        <ChoicePills
          label="How far back"
          options={ranges.map((value) => ({
            value,
            label: (
              <>
                {value} days
                {value > statsDays ? <PremiumMark /> : null}
              </>
            ),
          }))}
          value={range}
          onChange={(next) => {
            if (next > statsDays) ask({ feature: 'stats', place: 'dashboard' });
            else setRange(next);
          }}
        />
        {/* Beside the pages, and small: it is the least of the three. */}
        <Freshness className="ml-auto" />
        {pages.length > 1 ? (
          <ChoicePills
            label="Page"
            options={[
              { value: ALL, label: 'All pages' },
              ...pages.map((page) => ({ value: page.id, label: toName(page) })),
            ]}
            value={selected}
            onChange={setSelected}
          />
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="Visits"
          value={formatCount(views.total)}
          change={views.change}
          note={views.change === null ? `in the last ${range} days` : before}
        />
        <StatTile
          label="Messages"
          value={formatCount(messages.total)}
          change={messages.change}
          note={messages.change === null ? `in the last ${range} days` : before}
        />
        <StatTile
          label="Best day"
          value={views.best ? formatCount(views.best.value) : '0'}
          note={views.best ? formatWeekday(shownDays[views.best.index] ?? '') : 'No visits yet'}
        />
        <StatTile
          label="Visits of all time"
          value={formatCount(sum(shown.map((page) => page.totalViews)))}
          note={plural(shown.filter((page) => page.state === 'live').length, 'live page')}
        />
      </dl>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_24rem] 2xl:grid-cols-[minmax(0,1fr)_27rem]">
        <Panel className="p-5 sm:p-6">
          <ViewsChart days={shownDays} values={views.values} />
          <p className="mt-5 text-xs text-muted-foreground">
            {pages.some((page) => page.state === 'live')
              ? 'A visit is one person opening your page, counted once per browser session. Your own visits and search engine bots are not counted. Days are in UTC.'
              : 'Publish a portfolio and its visits will show here.'}
          </p>
        </Panel>
        {children}
      </div>

      <PageTable pages={shown} range={range} />
    </div>
  );
}
