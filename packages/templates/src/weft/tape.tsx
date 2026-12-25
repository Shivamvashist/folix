'use client';

import { motion, useScroll, useTransform } from 'motion/react';
import { type ReactNode, useRef } from 'react';

type TapeProps = { children: ReactNode; isStill: boolean };

/** How much of the tape sticks out of its case before anyone pulls, from 0 to 1. */
const OUT_AT_REST = 0.16;

/**
 * A tape measure that pulls out beside the roles as they scroll past, one length for a career.
 * The measuring is for show: the dates themselves are written next to each role. With less motion
 * it simply lies there, by CSS alone: the server cannot know who asked for that.
 */
export function Tape({ children, isStill }: TapeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.75', 'end 0.8'] });
  const y = useTransform(scrollYProgress, (at) => `${(at - 1) * (1 - OUT_AT_REST) * 100}%`);

  return (
    <div ref={ref} className="relative">
      <div aria-hidden="true" className="absolute top-0 bottom-0 left-0 w-7 @3xl:w-12">
        <div className="absolute inset-x-0 top-2 bottom-0 overflow-clip pb-3">
          <motion.div
            style={{ y: isStill ? 0 : y }}
            className="relative h-full motion-reduce:transform-none!"
          >
            <div className="h-full bg-(--t-accent) bg-[repeating-linear-gradient(180deg_in_srgb,oklch(0.25_0.03_265)_0_2px,transparent_2px_60px),repeating-linear-gradient(180deg_in_srgb,oklch(0.25_0.03_265)_0_1px,transparent_1px_12px)] bg-[length:62%_100%,32%_100%] bg-[position:100%_0,100%_0] bg-no-repeat shadow-[inset_4px_0_6px_-4px_oklch(1_0_0/0.8),inset_-4px_0_6px_-4px_oklch(0.25_0.03_265/0.35)]" />
            <div className="absolute inset-x-[-2px] bottom-0 h-3 rounded-b-sm bg-[linear-gradient(90deg,oklch(0.62_0.01_265),oklch(0.93_0.004_265)_40%,oklch(0.58_0.01_265))]" />
          </motion.div>
        </div>
        <div className="absolute -top-3 -left-1 h-6 w-9 rounded-md bg-[oklch(0.25_0.03_265)] shadow-[0_4px_8px_oklch(0.25_0.03_265/0.3),inset_0_1px_0_oklch(1_0_0/0.25)] @3xl:h-7 @3xl:w-14" />
      </div>
      {children}
    </div>
  );
}
