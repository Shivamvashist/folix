import { cn } from '@/lib/utils';

/** Marks something that is made already but cannot be had yet. */
export function SoonTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5.5 shrink-0 items-center rounded-[7px] border border-border bg-muted px-2 font-sans text-[0.6875rem] leading-none font-medium tracking-normal whitespace-nowrap text-foreground',
        className,
      )}
    >
      Coming soon
    </span>
  );
}
