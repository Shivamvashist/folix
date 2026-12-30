import { cn } from '@/lib/utils';

/** Marks what is not live yet. Outlined, because the brand colour alone is too light on white. */
export function UnpublishedDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'size-2.5 shrink-0 rounded-full border border-brand-foreground bg-brand dark:border-transparent',
        className,
      )}
    />
  );
}
