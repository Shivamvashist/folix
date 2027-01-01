'use client';

import { motion, useReducedMotion } from 'motion/react';

import { cn } from '@/lib/utils';

/** What each page could be for. The first two are free. */
const PAGES = ['Product roles', 'Freelance', 'Start-ups', 'Teaching', 'Talks'] as const;
const FREE = 2;

/** Two pages, and then more of them, one for each kind of reader. */
export function PortfoliosScene() {
  const shouldReduceMotion = useReducedMotion();
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-[2cqw] px-[5cqw]">
      {PAGES.map((page, index) => (
        <motion.div
          key={page}
          initial={shouldReduceMotion || index < FREE ? false : { opacity: 0, x: -70, rotate: -8 }}
          whileInView={{ opacity: 1, x: 0, rotate: 0 }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 150, damping: 17, delay: 0.35 + index * 0.13 }}
          className="flex aspect-3/4 w-[16cqw] max-w-28 flex-col overflow-hidden rounded-[1.8cqw] border border-pass-foreground/15 bg-pass-raised"
        >
          <span className={cn('h-[1.4cqw]', index < FREE ? 'bg-pass-foreground/25' : 'foil')} />
          <span className="flex flex-1 flex-col gap-[1.2cqw] p-[1.8cqw]">
            <span className="h-[3.4cqw] w-3/5 rounded-full bg-pass-foreground/25" />
            <span className="h-[1.2cqw] rounded-full bg-pass-foreground/12" />
            <span className="h-[1.2cqw] w-4/5 rounded-full bg-pass-foreground/12" />
            <span className="mt-auto font-display text-[2.3cqw] leading-tight font-semibold">{page}</span>
          </span>
        </motion.div>
      ))}
    </div>
  );
}
