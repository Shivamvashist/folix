'use client';

import { motion } from 'motion/react';

type IntakeProgressProps = {
  current: number;
  total: number;
  label: string;
};

/** A slim bar with a springy fill, and the step count in mono. */
export function IntakeProgress({ current, total, label }: IntakeProgressProps) {
  const fraction = total === 0 ? 0 : Math.min(1, current / total);
  return (
    <div className="flex items-center gap-4">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
      >
        <motion.div
          className="h-full origin-left rounded-full bg-brand"
          initial={false}
          animate={{ scaleX: fraction }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>
      <p aria-hidden="true" className="font-mono text-xs text-muted-foreground tabular-nums">
        {String(Math.min(current + 1, total)).padStart(2, '0')} / {String(total).padStart(2, '0')}
      </p>
    </div>
  );
}
