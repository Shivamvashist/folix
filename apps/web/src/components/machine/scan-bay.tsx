'use client';

import { motion } from 'motion/react';
import type { ReactNode } from 'react';

/**
 * Where a paper lands inside the machine: it comes down from the slot on two rails, in the light that
 * falls through it. Put a `CvScanner` in it.
 */
export function ScanBay({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute inset-x-2 -top-[100vh] bottom-1/2 border-x border-foreground/15 bg-linear-to-b from-brand/25 to-transparent max-lg:hidden"
      />
      <motion.div
        className="relative"
        initial={{ y: '-90vh' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 170, damping: 19 }}
      >
        {children}
      </motion.div>
    </div>
  );
}
