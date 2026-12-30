'use client';

import { Check } from 'lucide-react';
import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

type IntakeProgressProps = {
  /** The named parts of the flow, in order. */
  chapters: readonly string[];
  /** Which part this is, counted from 0. */
  current: number;
  /** How far through this part, from 0 to 1. */
  within?: number;
  label: string;
};

const FILL = { type: 'spring', stiffness: 120, damping: 20 } as const;

/** Where a flow is: one bar for each part of it, with its name. A finished part gets a tick. */
export function IntakeProgress({ chapters, current, within = 0, label }: IntakeProgressProps) {
  return (
    <ol aria-label={label} className="flex gap-2 sm:gap-3">
      {chapters.map((chapter, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        // A part that has just begun shows a little, so it is clear which one it is.
        const fraction = isDone ? 1 : isCurrent ? Math.max(0.08, within) : 0;
        return (
          <li key={chapter} aria-current={isCurrent ? 'step' : undefined} className="min-w-0 flex-1">
            <span className="block h-1.5 overflow-hidden rounded-full bg-muted">
              <motion.span
                className="block h-full origin-left rounded-full bg-brand"
                initial={false}
                animate={{ scaleX: fraction }}
                transition={FILL}
              />
            </span>
            <span
              className={cn(
                'mt-2 flex items-center gap-1.5 text-xs transition-colors duration-300 sm:text-sm',
                // On a phone the bars say the rest.
                isCurrent ? 'font-medium whitespace-nowrap' : 'text-muted-foreground max-sm:sr-only',
              )}
            >
              {chapter}
              {isDone ? (
                <motion.span
                  initial={{ scale: 0, rotate: -40 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                >
                  <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
                  <span className="sr-only">, done</span>
                </motion.span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
