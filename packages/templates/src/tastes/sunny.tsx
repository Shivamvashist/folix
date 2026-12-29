'use client';

import { motion, type Variants } from 'motion/react';

import { INK, TITLE } from '../alcove/style';
import type { TasteSceneProps } from './taste';

const DAY = { duration: 0.85, ease: [0.45, 0, 0.25, 1] } as const;
const DRIFT = { type: 'spring', stiffness: 90, damping: 16 } as const;

/** Morning on the left, evening on the right. A press runs through a whole day. */
const SUN: Variants = {
  rest: { rotate: -38, transition: DRIFT },
  hover: { rotate: 34, transition: DRIFT },
  picked: { rotate: [-78, 78, 34], transition: { ...DAY, times: [0, 0.75, 1] } },
};

/** Shadows fall away from it, */
const SHADOW: Variants = {
  rest: { x: '26%', transition: DRIFT },
  hover: { x: '-26%', transition: DRIFT },
  picked: { x: ['52%', '-52%', '-26%'], transition: { ...DAY, times: [0, 0.75, 1] } },
};
const MORNING: Variants = {
  rest: { opacity: 1 },
  hover: { opacity: 0 },
  picked: { opacity: [1, 0], transition: DAY },
};
const EVENING: Variants = {
  rest: { opacity: 0 },
  hover: { opacity: 1 },
  picked: { opacity: [0, 1], transition: DAY },
};

/** and the pebble watches it go by, then hops. */
const EYES: Variants = {
  rest: { x: '-28%', y: '-20%', transition: DRIFT },
  hover: { x: '28%', y: '-20%', transition: DRIFT },
  picked: { x: ['-45%', '45%', '0%'], y: '-20%', transition: { ...DAY, times: [0, 0.7, 1] } },
};
const PEBBLE: Variants = {
  rest: { y: '0%', scaleX: 1, scaleY: 1 },
  hover: { y: '0%', scaleX: 1, scaleY: 1 },
  picked: {
    y: ['0%', '0%', '-62%', '0%', '0%'],
    scaleX: [1, 1.14, 0.94, 1.1, 1],
    scaleY: [1, 0.78, 1.1, 0.86, 1],
    transition: { delay: 0.32, duration: 0.55, times: [0, 0.18, 0.5, 0.8, 1] },
  },
};

/** Alcove: a chalk wall, a hollow with a pebble in it, and a sun that can be moved. */
export function SunnyTaste({ word }: TasteSceneProps) {
  return (
    <span aria-hidden="true" className={`absolute inset-0 overflow-hidden bg-[oklch(0.945_0.012_75)] ${INK}`}>
      <motion.span
        variants={MORNING}
        className="absolute inset-0 bg-linear-to-br from-[oklch(0.9_0.06_45)] to-transparent to-60%"
      />
      <motion.span
        variants={EVENING}
        className="absolute inset-0 bg-linear-to-bl from-[oklch(0.86_0.1_65)] to-transparent to-65%"
      />

      <svg viewBox="0 0 100 60" className="absolute top-0 left-0 w-full" fill="none">
        <path
          d="M10 56 A40 40 0 0 1 90 56"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="0.9"
          strokeDasharray="0.1 3.4"
          strokeLinecap="round"
        />
      </svg>
      <motion.span variants={SUN} className="absolute top-[56cqi] left-1/2 block size-0">
        <span className="absolute -top-[46.5cqi] -left-[6.5cqi] size-[13cqi] rounded-full bg-[oklch(0.83_0.15_76)] shadow-[0_0_0_3cqi_oklch(0.85_0.14_80/0.25)]" />
      </motion.span>

      {/* The hollow, shaded on the side the light comes from. */}
      <span className="absolute top-[31cqi] left-[26cqi] h-[50cqi] w-[48cqi] overflow-hidden rounded-t-full rounded-b-[4cqi] bg-[oklch(0.87_0.025_65)] shadow-[0_0.5cqi_0_oklch(1_0_0/0.7)]">
        <motion.span
          variants={MORNING}
          className="absolute inset-0 rounded-[inherit] shadow-[inset_6cqi_4cqi_8cqi_oklch(0.36_0.05_45/0.34)]"
        />
        <motion.span
          variants={EVENING}
          className="absolute inset-0 rounded-[inherit] shadow-[inset_-6cqi_4cqi_8cqi_oklch(0.36_0.05_45/0.34)]"
        />
        <motion.span
          variants={SHADOW}
          className="absolute bottom-[1.5cqi] left-[10cqi] h-[5cqi] w-[28cqi] rounded-full bg-[oklch(0.36_0.05_45/0.35)] blur-[1.4cqi]"
        />
        <motion.span
          variants={PEBBLE}
          className="absolute bottom-[3cqi] left-[11cqi] block h-[21cqi] w-[26cqi] origin-bottom rounded-[50%_50%_44%_46%/62%_58%_42%_38%] bg-(--t-accent) shadow-[inset_0_2cqi_3cqi_oklch(1_0_0/0.45),inset_0_-3cqi_5cqi_oklch(0.3_0.06_50/0.24)]"
        >
          <motion.span
            variants={EYES}
            className="absolute top-[38%] left-1/2 -ml-[5cqi] flex w-[10cqi] justify-between"
          >
            <span className="h-[4.2cqi] w-[2.4cqi] rounded-full bg-(--t-on-accent)" />
            <span className="h-[4.2cqi] w-[2.4cqi] rounded-full bg-(--t-on-accent)" />
          </motion.span>
        </motion.span>
      </span>

      <span className={`absolute inset-x-0 bottom-[7cqi] text-center text-[27cqi] leading-none ${TITLE}`}>
        {word}
      </span>
    </span>
  );
}
