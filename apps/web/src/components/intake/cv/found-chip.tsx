'use client';

import type { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';

type FoundChipProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  /** Seconds to wait before it leaves the page. */
  delay: number;
};

/** One detail read from a CV. It flies in from the left, where the page is. */
export function FoundChip({ icon: Icon, label, value, delay }: FoundChipProps) {
  return (
    <motion.li
      initial={{ opacity: 0, x: -90, y: 20, scale: 0.6, rotate: -8 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 17, delay }}
      className="flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-soft"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground">
        <Icon aria-hidden="true" className="size-4.5" />
      </span>
      <span className="min-w-0">
        <span className="eyebrow block">{label}</span>
        <span className="block truncate font-medium">{value}</span>
      </span>
    </motion.li>
  );
}
