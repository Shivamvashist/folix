'use client';

import { motion, type Variants } from 'motion/react';

import { CAPS, FAINT, INK_FILL, LINE_FILL, PAPER, SERIF } from '../ink/style';
import type { TasteSceneProps } from './taste';

const SIGN = { duration: 0.75, ease: [0.65, 0, 0.35, 1] } as const;

const STROKE: Variants = {
  rest: { pathLength: 1 },
  hover: { pathLength: [0, 1], transition: SIGN },
  picked: { pathLength: [0, 1], transition: SIGN },
};

/** A drop falls on the paper, */
const DROP: Variants = {
  rest: { y: '-900%', opacity: 0 },
  hover: { y: '-900%', opacity: 0 },
  picked: { y: '0%', opacity: [1, 1, 0], transition: { duration: 0.3, ease: [0.6, 0, 1, 0.6] } },
};

/** and spreads until the page is ink. */
const BLOT: Variants = {
  rest: { scale: 0 },
  hover: { scale: 0 },
  picked: { scale: 1, transition: { delay: 0.28, duration: 0.6, ease: [0.3, 0.9, 0.3, 1] } },
};

/** The same word in the colour of the paper, for when the page is ink. */
const ON_INK: Variants = {
  rest: { opacity: 0 },
  hover: { opacity: 0 },
  picked: { opacity: 1, transition: { delay: 0.36, duration: 0.12 } },
};

/** Ink: a word on writing paper, signed. */
export function QuietTaste({ word }: TasteSceneProps) {
  return (
    <span aria-hidden="true" className={`absolute inset-0 overflow-hidden ${PAPER}`}>
      <span className={`absolute top-[8cqi] left-[8cqi] text-[4.4cqi]! ${CAPS} ${FAINT}`}>i.</span>
      <span className="absolute inset-x-[8cqi] bottom-[10cqi] space-y-[5cqi]">
        <span className={`block h-px ${LINE_FILL}`} />
        <span className={`block h-px ${LINE_FILL}`} />
        <span className={`block h-px w-2/3 ${LINE_FILL}`} />
      </span>
      <motion.span
        variants={BLOT}
        className={`absolute top-1/2 left-1/2 -mt-[130cqi] -ml-[130cqi] size-[260cqi] rounded-full ${INK_FILL}`}
      />
      <motion.span
        variants={DROP}
        className={`absolute top-1/2 left-1/2 -ml-[2cqi] h-[6cqi] w-[4cqi] rounded-[50%_50%_50%_50%/70%_70%_30%_30%] ${INK_FILL}`}
      />
      <span className="absolute inset-x-[8cqi] top-[34%]">
        <span className={`relative block text-[31cqi] leading-none tracking-[-0.02em] italic ${SERIF}`}>
          {word}
          <motion.span variants={ON_INK} className="absolute inset-0 text-[oklch(0.975_0.009_85)]">
            {word}
          </motion.span>
        </span>
        <svg viewBox="0 0 320 24" className="mt-[1cqi] w-[72cqi] overflow-visible">
          <motion.path
            variants={STROKE}
            d="M3 15 C 60 6, 120 20, 180 11 S 280 6, 316 12"
            fill="none"
            stroke="var(--t-accent)"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </span>
  );
}
