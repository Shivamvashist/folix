'use client';

import { RefreshCw } from 'lucide-react';

import { usePulse } from '@/hooks/use-app-data';
import { cn } from '@/lib/utils';

/**
 * Says quietly that the figures keep themselves up to date, and lets someone who cannot wait ask now.
 * It is the only thing that moves while they are read again: what is on screen stays.
 */
export function Freshness({ className }: { className?: string }) {
  const { isUpdating, hasFailed, update } = usePulse();
  const text = isUpdating ? 'Updating' : hasFailed ? 'Could not update' : 'Up to date';
  return (
    <button
      type="button"
      onClick={update}
      aria-disabled={isUpdating}
      title="These figures refresh by themselves. Press to ask now."
      className={cn(
        'flex h-9 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      <RefreshCw
        aria-hidden="true"
        className={cn('size-3.5', isUpdating && 'animate-spin motion-reduce:animate-none')}
      />
      {/* On a phone only the icon, so it fits beside the filters. Unless something is wrong. */}
      <span aria-live="polite" className={cn(!hasFailed && 'max-sm:sr-only')}>
        {text}
      </span>
    </button>
  );
}
