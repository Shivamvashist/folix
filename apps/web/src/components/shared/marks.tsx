import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * The three editing marks that are the Folix brand: a highlighter stroke, a struck-out word
 * and a handwritten margin note. Use them where they mean something, one or two per screen.
 */

type MarkProps = {
  children: ReactNode;
  className?: string;
};

/** A highlighter stroke behind a word or short phrase. `isAnimated` draws it in on load. */
export function Highlight({ children, className, isAnimated = false }: MarkProps & { isAnimated?: boolean }) {
  return (
    <span className={cn('highlight text-brand-foreground', isAnimated && 'highlight-animated', className)}>
      {children}
    </span>
  );
}

/** A word the editor crossed out: what Folix replaces. Decorative, so hidden from screen readers. */
export function Struck({ children, className }: MarkProps) {
  return (
    <span aria-hidden="true" className={cn('relative inline-block text-muted-foreground/50', className)}>
      {children}
      <span className="absolute top-[55%] right-[-2%] left-[-2%] h-[0.07em] rounded-full bg-foreground" />
    </span>
  );
}

/** A handwritten margin note. Decorative, so hidden from screen readers. */
export function Note({ children, className }: MarkProps) {
  return (
    <span aria-hidden="true" className={cn('note inline-block', className)}>
      {children}
    </span>
  );
}
