import { cn } from '@/lib/utils';

type CountBadgeProps = {
  count: number;
  /** What is counted, for screen readers. */
  what: string;
  className?: string;
};

/** How many of something wait. Nothing at all for none. */
export function CountBadge({ count, what, className }: CountBadgeProps) {
  if (count === 0) return null;
  return (
    <span
      className={cn(
        'flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[0.6875rem] font-semibold text-brand-foreground tabular-nums',
        className,
      )}
    >
      {/* A new number settles in, so a message that arrives is noticed. */}
      <span
        key={count}
        aria-hidden="true"
        className="animate-in duration-300 zoom-in-50 motion-reduce:animate-none"
      >
        {count > 99 ? '99+' : count}
      </span>
      <span className="sr-only">
        {what}: {count}
      </span>
    </span>
  );
}
