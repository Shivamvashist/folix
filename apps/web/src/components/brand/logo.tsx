import { cn } from '@/lib/utils';

type LogoProps = {
  className?: string;
};

/** The Folix mark and wordmark. The mark takes the text colour, with the folded corner in the brand colour. */
export function Logo({ className }: LogoProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 font-display text-xl font-semibold tracking-tight',
        className,
      )}
    >
      <LogoMark className="size-6" />
      folix
    </span>
  );
}

/** A page with a folded corner: a folio. */
export function LogoMark({ className }: LogoProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('shrink-0', className)}>
      <path
        d="M4.5 4.5A2.5 2.5 0 0 1 7 2h6.5l6 6v11.5A2.5 2.5 0 0 1 17 22H7a2.5 2.5 0 0 1-2.5-2.5z"
        fill="currentColor"
      />
      <path d="M13.5 2l6 6H16a2.5 2.5 0 0 1-2.5-2.5z" className="fill-brand" />
    </svg>
  );
}
