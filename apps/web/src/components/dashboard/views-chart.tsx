'use client';

import { useId, useState } from 'react';

import { cn } from '@/lib/utils';

const DAY_LABEL = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const FULL_DAY = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

function formatDay(day: string, format = DAY_LABEL): string {
  return format.format(new Date(`${day}T00:00:00Z`));
}

/** The smallest clean number (1, 2 or 5 times a power of ten) at or above `value`. */
function niceCeiling(value: number): number {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((multiple) => multiple * power >= value) ?? 10;
  return step * power;
}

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
  const top = niceCeiling(Math.max(0, ...values));
  const ticks = [top, top / 2, 0];
  const total = values.reduce((sum, value) => sum + value, 0);
  const peak = Math.max(0, ...values);
  const peakIndex = values.indexOf(peak);

  return (
    <figure className="mt-8" aria-labelledby={titleId}>
      <figcaption className="flex items-baseline justify-between gap-4">
        <span id={titleId} className="text-sm font-medium">
          Visits per day, last 30 days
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
        <div className="mt-4 max-h-72 overflow-y-auto rounded-2xl border border-border">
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
                  <td className="px-4 py-1.5">{formatDay(day, FULL_DAY)}</td>
                  <td className="px-4 py-1.5 text-right tabular-nums">{values[index] ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          role="img"
          aria-label={`${total} visits in the last 30 days${peak > 0 ? `, most on ${formatDay(days[peakIndex] ?? '', FULL_DAY)} with ${peak}` : ''}.`}
          className="mt-4 grid grid-cols-[2.25rem_1fr] gap-x-2"
        >
          <div
            aria-hidden="true"
            className="relative h-48 text-right text-xs text-muted-foreground tabular-nums"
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
          <div className="relative h-48" onPointerLeave={() => setActive(null)}>
            {ticks.map((tick, index) => (
              <span
                key={tick}
                aria-hidden="true"
                className={cn('absolute inset-x-0 h-px', tick === 0 ? 'bg-foreground/25' : 'bg-border')}
                style={{ top: `${index * 50}%` }}
              />
            ))}
            <div className="absolute inset-0 flex items-end gap-0.5">
              {values.map((value, index) => (
                <div
                  key={days[index]}
                  onPointerEnter={() => setActive(index)}
                  className="relative flex h-full flex-1 items-end justify-center"
                >
                  <span
                    className={cn(
                      'w-full max-w-6 rounded-t-[4px] bg-chart transition-opacity',
                      active !== null && active !== index && 'opacity-45',
                    )}
                    style={{ height: value === 0 ? 0 : `max(2px, ${(value / top) * 100}%)` }}
                  />
                  {active === index ? (
                    <span
                      className={cn(
                        'pointer-events-none absolute bottom-full z-10 mb-2 rounded-xl border border-border bg-popover px-3 py-2 text-xs whitespace-nowrap shadow-soft',
                        // Kept inside the chart at both ends.
                        index < 3
                          ? 'left-0'
                          : index > values.length - 4
                            ? 'right-0'
                            : 'left-1/2 -translate-x-1/2',
                      )}
                    >
                      <span className="block text-muted-foreground">
                        {formatDay(days[index] ?? '', FULL_DAY)}
                      </span>
                      <span className="block font-semibold tabular-nums">
                        {value} {value === 1 ? 'visit' : 'visits'}
                      </span>
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
            {total === 0 ? (
              <p className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
                No visits yet. Share your page and they will show up here.
              </p>
            ) : null}
          </div>
          <div
            aria-hidden="true"
            className="col-start-2 mt-2 flex justify-between text-xs text-muted-foreground"
          >
            <span>{formatDay(days[0] ?? '')}</span>
            <span>{formatDay(days[Math.floor(days.length / 2)] ?? '')}</span>
            <span>Today</span>
          </div>
        </div>
      )}
    </figure>
  );
}
