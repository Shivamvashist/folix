import type { PageState } from '@/lib/page-state';
import { cn } from '@/lib/utils';

const STATES: Record<PageState, { label: string; className: string }> = {
  live: { label: 'Live', className: 'bg-brand text-brand-foreground' },
  draft: { label: 'Draft', className: 'bg-muted text-muted-foreground' },
  takenDown: { label: 'Taken down', className: 'bg-destructive/10 text-destructive' },
};

/** Whether visitors can see a portfolio. */
export function StatusPill({ state }: { state: PageState }) {
  const { label, className } = STATES[state];
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
