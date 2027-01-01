import { cn } from '@/lib/utils';

/** Marks something that needs a pass. It sits beside the thing, never on top of somebody's page. */
export function PremiumTag({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5.5 shrink-0 items-center gap-1.5 rounded-[7px] bg-pass pr-2 pl-1 font-sans text-[0.6875rem] leading-none font-medium tracking-normal text-pass-foreground',
        className,
      )}
    >
      <span aria-hidden="true" className="foil h-3.5 w-1.5 rounded-[2px]" />
      Premium
    </span>
  );
}
