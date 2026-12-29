'use client';

import { type CollectionId, TEMPLATE_COLLECTIONS, TEMPLATE_LIST } from '@folix/templates';
import { motion, useReducedMotion } from 'motion/react';

import { moveInRadioGroup } from '@/lib/radio-keys';
import { cn } from '@/lib/utils';

export type CollectionChoice = CollectionId | 'all';

type CollectionFilterProps = {
  value: CollectionChoice;
  onChange: (choice: CollectionChoice) => void;
};

const CHOICES: readonly { id: CollectionChoice; name: string; count: number }[] = [
  { id: 'all', name: 'All', count: TEMPLATE_LIST.length },
  ...TEMPLATE_COLLECTIONS.map(({ id, name, templates }) => ({ id, name, count: templates.length })),
];

/** Which collection to show. The ink pill slides to the chosen one. */
export function CollectionFilter({ value, onChange }: CollectionFilterProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="radiogroup"
      onKeyDown={moveInRadioGroup}
      aria-label="Collection"
      className="flex flex-wrap gap-1"
    >
      {CHOICES.map((choice) => {
        const isSelected = choice.id === value;
        return (
          <button
            key={choice.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(choice.id)}
            className={cn(
              'relative h-10 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              isSelected ? 'text-background' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {isSelected ? (
              <motion.span
                layoutId="collection-pill"
                transition={
                  shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }
                }
                className="absolute inset-0 rounded-full bg-foreground"
              />
            ) : null}
            <span className="relative">
              {choice.name}
              <span className="ml-1.5 text-xs tabular-nums opacity-60">{choice.count}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
