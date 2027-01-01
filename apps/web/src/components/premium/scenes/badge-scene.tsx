'use client';

import { motion, useReducedMotion } from 'motion/react';

/** The foot of a page. The little label on it comes loose at one corner, and falls off. */
export function BadgeScene() {
  const shouldReduceMotion = useReducedMotion();
  return (
    <div className="absolute inset-0 grid place-items-center px-[7cqw]">
      <div className="w-full max-w-md rounded-b-2xl border border-t-0 border-pass-foreground/15 bg-pass-raised px-5 pb-4">
        <div className="space-y-2.5 pt-10 pb-7">
          <span className="block h-2 w-3/5 rounded-full bg-pass-foreground/12" />
          <span className="block h-2 w-4/5 rounded-full bg-pass-foreground/12" />
          <span className="block h-4 w-2/5 rounded-full bg-pass-foreground/25" />
        </div>
        <div className="relative flex h-11 items-center border-t border-pass-foreground/15">
          <motion.span
            animate={
              shouldReduceMotion
                ? { rotate: 14, y: 16, opacity: 1 }
                : {
                    rotate: [0, 0, 16, 12, 15, 38],
                    y: [0, 0, 2, 2, 2, 130],
                    opacity: [1, 1, 1, 1, 1, 0],
                  }
            }
            transition={{
              duration: 4.2,
              times: [0, 0.28, 0.4, 0.5, 0.6, 0.78],
              repeat: Infinity,
              repeatDelay: 0.2,
              ease: 'easeInOut',
            }}
            className="origin-top-left rounded-lg bg-pass-foreground px-3 py-1.5 text-sm whitespace-nowrap text-pass shadow-lift"
          >
            Made with <span className="font-display font-semibold">Folix</span>
          </motion.span>
        </div>
      </div>
    </div>
  );
}
