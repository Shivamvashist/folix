import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

import { cn } from '@/lib/utils';

type StatTileProps = {
  label: string;
  value: string;
  /** Against the days before, in percent. Null when there is nothing to compare with. */
  change?: number | null;
  /** Said in place of the change, or after it. */
  note: string;
};

/** One figure of the dashboard: what it is, how much, and what to compare it with. */
export function StatTile({ label, value, change = null, note }: StatTileProps) {
  const isUp = change !== null && change >= 0;
  const Arrow = isUp ? ArrowUpRight : ArrowDownRight;
  return (
    <div className="flex flex-col rounded-2xl border border-border bg-card p-4 sm:p-5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-2 font-display text-3xl leading-none font-semibold tracking-tight tabular-nums sm:text-4xl">
        {value}
      </dd>
      <dd className="mt-3 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground sm:text-sm">
        {change !== null ? (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 font-medium',
              isUp ? 'text-success' : 'text-destructive',
            )}
          >
            <Arrow aria-hidden="true" className="size-4" />
            <span className="sr-only">{isUp ? 'Up' : 'Down'} </span>
            {Math.abs(change)}%
          </span>
        ) : null}
        {note}
      </dd>
    </div>
  );
}
