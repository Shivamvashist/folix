import { cn } from '@/lib/utils';

/** The smallest sign of premium, for a tile or a pill with no room for the tag: a sliver of foil. */
export function PremiumMark({ className }: { className?: string }) {
  return (
    <span
      className={cn('foil inline-block h-3.5 w-1.5 shrink-0 rounded-[2px] ring-1 ring-pass/40', className)}
    >
      <span className="sr-only">, premium</span>
    </span>
  );
}
