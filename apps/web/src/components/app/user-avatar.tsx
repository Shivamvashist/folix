import { cn } from '@/lib/utils';

/** The first letter of a name on lime. No picture from Google or GitHub: pages load from this site only. */
export function UserAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full bg-brand font-display text-base leading-none font-semibold text-brand-foreground uppercase',
        className,
      )}
    >
      {[...name.trim()][0] ?? '?'}
    </span>
  );
}
