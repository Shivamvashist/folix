'use client';

import type { ReactNode } from 'react';

import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

type ChoicePillsProps<TValue extends string | number> = {
  /** What the choice is about, for screen readers. */
  label: string;
  options: readonly { value: TValue; label: ReactNode }[];
  value: TValue;
  onChange: (value: TValue) => void;
  className?: string;
};

/** One of a few, all in view: a filter or a range. Arrow keys move between them. */
export function ChoicePills<TValue extends string | number>({
  label,
  options,
  value,
  onChange,
  className,
}: ChoicePillsProps<TValue>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={moveInRadioGroup}
      className={cn(
        'flex max-w-full [scrollbar-width:none] gap-0.5 overflow-x-auto rounded-full bg-muted p-1',
        className,
      )}
    >
      {options.map((option) => {
        const isChosen = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isChosen}
            tabIndex={isChosen ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              isChosen
                ? 'bg-card shadow-soft dark:bg-foreground/14'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
