'use client';

import { motion, type Variants } from 'motion/react';

import { INK, NIGHT, seeded, TITLE } from '../nova/style';
import type { TasteSceneProps } from './taste';

const TURN: Variants = {
  rest: { rotate: 0, transition: { duration: 1.2, ease: [0.2, 0.7, 0.2, 1] } },
  hover: { rotate: 26, transition: { duration: 2.4, ease: [0.2, 0.7, 0.2, 1] } },
  picked: { rotate: 200, transition: { duration: 1.1, ease: [0.5, 0, 0.2, 1] } },
};

const FLARE: Variants = {
  rest: { scale: 1 },
  hover: { scale: 1.5 },
  picked: { scale: [1, 6, 3], transition: { duration: 0.9, times: [0, 0.5, 1] } },
};

/** The light each star leaves while the picture is open: `longer` is how much of a circle it draws. */
const TRAIL: Variants = {
  rest: ({ length }: Trail) => ({ pathLength: length }),
  hover: ({ length }: Trail) => ({ pathLength: length * 2, transition: { duration: 1.8 } }),
  picked: ({ length }: Trail) => ({ pathLength: Math.min(0.94, length * 5), transition: { duration: 0.9 } }),
};

type Trail = { radius: number; from: number; length: number; light: number };

const random = seeded(11);
const TRAILS: readonly Trail[] = Array.from({ length: 22 }, (_, index) => ({
  radius: 7 + index * 4.2,
  from: Math.round(random() * 360),
  length: Math.round((0.04 + random() * 0.13) * 1000) / 1000,
  light: Math.round((0.35 + random() * 0.6) * 100) / 100,
}));

/** Nova: a long exposure of the night, turning around the one star that stands still. */
export function DreamyTaste({ word }: TasteSceneProps) {
  return (
    <span aria-hidden="true" className={`absolute inset-0 overflow-hidden ${NIGHT} ${INK}`}>
      <span className="absolute top-[36%] left-[64%]">
        <motion.span variants={TURN} className="absolute -top-[100cqi] -left-[100cqi] block size-[200cqi]">
          <svg viewBox="-100 -100 200 200" className="size-full" fill="none" stroke="currentColor">
            {TRAILS.map((trail) => (
              <g key={trail.radius} transform={`rotate(${trail.from})`} opacity={trail.light}>
                <motion.circle variants={TRAIL} custom={trail} r={trail.radius} strokeWidth="0.55" />
              </g>
            ))}
          </svg>
        </motion.span>
        <motion.span
          variants={FLARE}
          className="absolute -top-[1.2cqi] -left-[1.2cqi] block size-[2.4cqi] rounded-full bg-(--t-accent) shadow-[0_0_6cqi_1cqi_var(--t-accent)]"
        />
      </span>
      <span className={`absolute bottom-[8cqi] left-[8cqi] text-[25cqi] leading-none ${TITLE}`}>{word}</span>
    </span>
  );
}
