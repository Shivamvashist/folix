import type * as React from 'react';
import { cn } from 'cn';

/**
 * A setting that takes effect at once, on or off. A real input underneath, like `Checkbox`, so labels
 * and the keyboard work as they always do. Put it inside its `label` for a comfortable target.
 */
function Switch({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type' | 'role'>) {
  return (
    <span className={cn('relative flex h-6 w-10 shrink-0', className)}>
      <input
        type="checkbox"
        role="switch"
        data-slot="switch"
        className="peer h-6 w-10 cursor-pointer appearance-none rounded-full border border-foreground/50 bg-muted transition-colors duration-200 outline-none checked:border-foreground checked:bg-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
        {...props}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-1 size-4 rounded-full bg-foreground/60 transition-[translate,background-color] duration-300 ease-out-expo peer-checked:translate-x-4 peer-checked:bg-brand peer-active:scale-90 motion-reduce:transition-none forced-colors:bg-[CanvasText]"
      />
    </span>
  );
}

export { Switch };
