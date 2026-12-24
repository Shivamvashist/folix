import type * as React from 'react';
import { cn } from 'cn';

/**
 * A checkbox whose tick is drawn like a pen mark. A real input underneath, so labels, forms and
 * the keyboard work as they always do. Put it inside its `label` for a comfortable target.
 */
function Checkbox({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type'>) {
  return (
    <span className={cn('relative flex size-6 shrink-0', className)}>
      <input
        type="checkbox"
        data-slot="checkbox"
        className="peer size-6 cursor-pointer appearance-none rounded-lg border border-input bg-card transition-[background-color,border-color,transform] duration-200 outline-none checked:border-brand checked:bg-brand focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-90 disabled:cursor-not-allowed disabled:opacity-50"
        {...props}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute inset-0 size-6 fill-none stroke-brand-foreground stroke-[2.5] transition-[stroke-dashoffset] duration-300 [stroke-dasharray:1] [stroke-dashoffset:1] [stroke-linecap:round] [stroke-linejoin:round] peer-checked:[stroke-dashoffset:0]"
      >
        <path pathLength="1" d="M6.5 12.8 10.4 16.6 17.8 7.6" />
      </svg>
    </span>
  );
}

export { Checkbox };
