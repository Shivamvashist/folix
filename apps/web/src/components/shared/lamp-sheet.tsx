import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type LampSheetProps = {
  /** A proofreader's mark on the back of the sheet, for a sheet with room for one. It only shows with the lamp behind it. */
  mark?: string;
  /** Where the mark sits and how large it is. Keep it clear of the text. */
  markClassName?: string;
  className?: string;
  children: ReactNode;
};

/** One sheet of paper on a `LampGrid`. */
export function LampSheet({ mark, markClassName, className, children }: LampSheetProps) {
  return (
    <div
      data-sheet
      className={cn('relative isolate h-full rounded-3xl border border-border bg-card p-7', className)}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        <div className="lamp-glow absolute inset-0" />
        {mark ? (
          <span className={cn('lamp-mark absolute font-hand leading-none font-bold', markClassName)}>
            {mark}
          </span>
        ) : null}
      </div>
      <div aria-hidden="true" className="lamp-edge absolute -inset-px" />
      {children}
    </div>
  );
}
