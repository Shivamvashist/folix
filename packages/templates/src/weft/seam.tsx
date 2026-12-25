'use client';

import { motion, useScroll, useTransform } from 'motion/react';
import { type ReactNode, useRef } from 'react';

type SeamProps = { children: ReactNode; isStill: boolean; className?: string };

/** Where on the screen the needle stays while the page runs under it, 0 at the top. */
const NEEDLE_AT = 0.62;

/**
 * Sews down the margin as the page scrolls: a running stitch follows a needle that stays put
 * while the cloth moves. Pure decoration, only where there is a margin wide enough for it, and
 * not for people who asked for less motion. That is left to CSS: the server cannot know it.
 */
export function Seam({ children, isStill, className }: SeamProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: [`start ${NEEDLE_AT}`, `end ${NEEDLE_AT}`],
  });
  // Two opposite moves uncover the stitches without resizing anything.
  const sewn = useTransform(scrollYProgress, (at) => `${(at - 1) * 100}%`);
  const held = useTransform(scrollYProgress, (at) => `${(1 - at) * 100}%`);

  return (
    <div ref={ref} className={`relative ${className ?? ''}`}>
      {isStill ? null : (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-[1.6cqi] hidden w-5 overflow-clip motion-safe:@6xl:block"
        >
          <motion.div style={{ y: sewn }} className="relative h-full">
            {/* The thread stops at the eye of the needle. */}
            <div className="h-full overflow-clip [clip-path:inset(0_0_4.4rem_0)]">
              <motion.div
                style={{ y: held }}
                className="mx-auto h-full w-[3px] bg-[repeating-linear-gradient(180deg_in_srgb,var(--t-accent-text)_0_13px,transparent_13px_21px)]"
              />
            </div>
            <Needle />
          </motion.div>
        </div>
      )}
      {children}
    </div>
  );
}

function Needle() {
  return (
    <svg
      viewBox="0 0 10 64"
      className="absolute bottom-0 left-1/2 h-20 w-3 -translate-x-1/2 drop-shadow-[3px_5px_3px_oklch(0.25_0.03_265/0.25)]"
    >
      <path
        d="M5 64 C3.4 48 2.6 22 2.8 9 A2.2 4.5 0 0 1 7.2 9 C7.4 22 6.6 48 5 64 Z"
        fill="oklch(0.72 0.01 265)"
      />
      <path d="M5 62 C4.4 46 4 22 4.2 14 L5 14 Z" fill="oklch(0.94 0.004 265)" />
      <ellipse cx="5" cy="8.5" rx="0.9" ry="3.2" fill="oklch(0.36 0.02 265)" />
    </svg>
  );
}
