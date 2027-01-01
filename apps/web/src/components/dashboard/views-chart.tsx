'use client';

import { useId, useState } from 'react';

import { getChartTop, sum } from '@/lib/activity';
import { formatShortDay, formatWeekday, plural } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Visits per day as columns, one per day, growing from a shared baseline. Thin columns with a
 * rounded top, a hairline grid with three clean ticks, and a tooltip for the day under the
 * pointer. One series, so no legend: the title says what is plotted. The same numbers are
 * available as a table, for screen readers and anyone who prefers one.
 */
export function ViewsChart({ days, values }: { days: string[]; values: number[] }) {
  const titleId = useId();
  const [active, setActive] = useState<number | null>(null);
  const [isTable, setTable] = useState(false);
  const top = getChartTop(Math.max(0, ...values));
  const ticks = [top, top / 2, 0];
  const total = sum(values);
  const peak = Math.max(0, ...values);
  const peakIndex = values.indexOf(peak);

  return (
    <figure aria-labelledby={titleId}>
      <figcaption className="flex items-baseline justify-between gap-4">
        <span id={titleId}>
          <span className="font-display text-xl font-semibold tracking-tight">Visits per day</span>{' '}
          <span className="ml-1 text-sm text-muted-foreground">last {days.length} days</span>
        </span>
        <button
          type="button"
          aria-pressed={isTable}
          onClick={() => setTable((value) => !value)}
          className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {isTable ? 'Show chart' : 'Show as table'}
        </button>
      </figcaption>

      {isTable ? (
        <div className="mt-5 max-h-80 overflow-y-auto rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card text-left text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">
                  Day
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Visits
                </th>
              </tr>
            </thead>
            <tbody>
              {days.map((day, index) => (
                <tr key={day} className="border-t border-border">
                  <td className="px-4 py-1.5">{formatWeekday(day)}</td>
                  <td className="px-4 py-1.5 text-right tabular-nums">{values[index] ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          role="img"
          aria-label={`${plural(total, 'visit')} in the last ${days.length} days${peak > 0 ? `, most on ${formatWeekday(days[peakIndex] ?? '')} with ${peak}` : ''}.`}
          className="mt-6 grid grid-cols-[2.25rem_1fr] gap-x-2"
        >
          <div
            aria-hidden="true"
            className="relative h-56 text-right text-xs text-muted-foreground tabular-nums xl:h-72"
          >
            {ticks.map((tick, index) => (
              <span
                key={tick}
                className="absolute right-0 -translate-y-1/2"
                style={{ top: `${index * 50}%` }}
              >
                {tick}
              </span>
            ))}
          </div>
          <div className="relative h-56 xl:h-72" onPointerLeave={() => setActive(null)}>
            {ticks.map((tick, index) => (
              <span
                key={tick}
                aria-hidden="true"
                className={cn('absolute inset-x-0 h-px', tick === 0 ? 'bg-foreground/25' : 'bg-border')}
                style={{ top: `${index * 50}%` }}
              />
            ))}
            <div className={cn('absolute inset-0 flex items-end', days.length > 30 && 'gap-px')}>
              {values.map((value, index) => (
                <div
                  key={days[index]}
                  onPointerEnter={() => setActive(index)}
                  className="relative flex h-full flex-1 items-end justify-center"
                >
                  <span
                    className={cn(
                      'w-[72%] max-w-7 bg-chart transition-opacity',
                      days.length > 30 ? 'rounded-t-[2px]' : 'rounded-t-[4px]',
                      active !== null && active !== index && 'opacity-45',
                    )}
                    style={{ height: value === 0 ? 0 : `max(2px, ${(value / top) * 100}%)` }}
                  />
                  {active === index ? (
                    <span
                      className={cn(
                        'pointer-events-none absolute bottom-full z-10 mb-2 rounded-xl border border-border bg-popover px-3 py-2 text-xs whitespace-nowrap shadow-soft',
                        // Kept inside the chart at both ends.
                        index < values.length * 0.1
                          ? 'left-0'
                          : index > values.length * 0.87
                            ? 'right-0'
                            : 'left-1/2 -translate-x-1/2',
                      )}
                    >
                      <span className="block text-muted-foreground">{formatWeekday(days[index] ?? '')}</span>
                      <span className="block font-semibold tabular-nums">{plural(value, 'visit')}</span>
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
            {total === 0 ? (
              <p className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
                <span className="bg-card px-3 text-center text-balance">
                  No visits yet. Share your page and they will show up here.
                </span>
              </p>
            ) : null}
          </div>
          <div
            aria-hidden="true"
            className="col-start-2 mt-2 flex justify-between text-xs text-muted-foreground"
          >
            <span>{formatShortDay(days[0] ?? '')}</span>
            <span>{formatShortDay(days[Math.floor(days.length / 2)] ?? '')}</span>
            <span>Today</span>
          </div>
        </div>
      )}
    </figure>
  );
}
