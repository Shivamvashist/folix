import { Check } from 'lucide-react';
import { type ComponentProps, useId } from 'react';

import { cn } from '@/lib/utils';

type PaperFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string;
  error?: string;
  /** Filled in well: a small tick at the end of the line. */
  isGood: boolean;
};

/** One line to write on. The line inks itself from the left while the field is being used. */
export function PaperField({ label, error, isGood, className, ...props }: PaperFieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
      </label>
      <div className="group relative mt-1 flex items-center">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="h-12 w-full min-w-0 border-b border-input bg-transparent pr-8 font-display text-xl font-medium tracking-tight outline-none placeholder:text-muted-foreground/60 aria-invalid:border-destructive"
          {...props}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 rounded-full transition-transform duration-500 ease-out-expo group-focus-within:scale-x-100',
            error ? 'bg-destructive' : 'bg-foreground',
          )}
        />
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute right-0 flex size-5 items-center justify-center rounded-full bg-brand text-brand-foreground transition-[opacity,transform] duration-300 ease-out-expo',
            isGood ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
          )}
        >
          <Check className="size-3" strokeWidth={3} />
        </span>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
