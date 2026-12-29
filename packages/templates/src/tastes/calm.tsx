'use client';

import { motion, type Variants } from 'motion/react';

import { INK, SERIF } from '../pond/style';
import type { TasteSceneProps } from './taste';

const GLIDE = { type: 'spring', stiffness: 40, damping: 12 } as const;

/** Each fish swims on a circle of its own. A press drops food in the middle, and round they go. */
const SWIM: Variants = {
  rest: ({ from }: Fish) => ({ rotate: from, transition: GLIDE }),
  hover: ({ from, way }: Fish) => ({ rotate: from + way * 48, transition: GLIDE }),
  picked: ({ from, way }: Fish) => ({
    rotate: from + way * 300,
    transition: { duration: 0.95, ease: [0.4, 0, 0.2, 1] },
  }),
};
const TAIL: Variants = {
  rest: { rotate: 0 },
  hover: { rotate: [0, 18, -18, 12, 0], transition: { duration: 1.1 } },
  picked: { rotate: [0, 24, -24, 24, -24, 0], transition: { duration: 0.9 } },
};

const RIPPLE: Variants = {
  rest: { scale: 0, opacity: 0 },
  hover: { scale: 0, opacity: 0 },
  picked: (index: number) => ({
    scale: [0, 1],
    opacity: [0.9, 0],
    transition: { delay: index * 0.16, duration: 0.7, ease: 'easeOut' },
  }),
};
const PAD: Variants = {
  rest: { rotate: 0, scale: 1, transition: GLIDE },
  hover: { rotate: 14, scale: 1, transition: GLIDE },
  picked: { rotate: [0, 10, -6, 4], scale: [1, 1.07, 0.97, 1], transition: { delay: 0.2, duration: 0.7 } },
};

type Fish = { radius: number; from: number; way: 1 | -1; size: number; isCoral: boolean };

const SHOAL: readonly Fish[] = [
  { radius: 33, from: -28, way: 1, size: 31, isCoral: false },
  { radius: 26, from: 158, way: 1, size: 25, isCoral: true },
  { radius: 42, from: 212, way: 1, size: 21, isCoral: false },
];

/** Seen from above, swimming to the right. */
function Koi({ isCoral }: { isCoral: boolean }) {
  const body = isCoral ? 'fill-(--t-accent)' : 'fill-[oklch(0.985_0.006_90)]';
  const spot = isCoral ? 'fill-[oklch(0.985_0.006_90)]' : 'fill-(--t-accent)';
  return (
    <svg viewBox="0 0 100 44" className="block w-full overflow-visible">
      <motion.g variants={TAIL} style={{ transformBox: 'fill-box', transformOrigin: '100% 50%' }}>
        <path
          d="M26 22 C 14 18, 8 8, 0 5 C 5 15, 5 29, 0 39 C 8 36, 14 26, 26 22 Z"
          className={body}
          opacity="0.8"
        />
      </motion.g>
      <path
        d="M64 13 C 60 4, 52 1, 46 2 C 50 7, 52 11, 53 15 Z M64 31 C 60 40, 52 43, 46 42 C 50 37, 52 33, 53 29 Z"
        className={body}
        opacity="0.75"
      />
      <path
        d="M20 22 C 34 9, 62 8, 82 13 C 94 16, 98 20, 98 22 C 98 24, 94 28, 82 31 C 62 36, 34 35, 20 22 Z"
        className={body}
      />
      <path
        d="M74 12 C 84 12, 90 17, 88 23 C 82 27, 73 24, 71 18 C 71 15, 72 13, 74 12 Z M42 14 C 52 11, 60 15, 58 21 C 53 28, 42 28, 38 22 C 38 18, 39 16, 42 14 Z"
        className={spot}
      />
      <circle cx="90" cy="17.5" r="1.7" className="fill-[oklch(0.25_0.04_220)]" />
      <circle cx="90" cy="26.5" r="1.7" className="fill-[oklch(0.25_0.04_220)]" />
    </svg>
  );
}

/** A leaf with a slice missing, as a lily has. */
function Pad({ className }: { className: string }) {
  return (
    <motion.svg variants={PAD} viewBox="-50 -50 100 100" className={`absolute overflow-visible ${className}`}>
      <path
        d="M0 0 L46 -18 A 49 49 0 1 1 30 -39 Z"
        transform="translate(5 9)"
        className="fill-[oklch(0.45_0.06_200/0.28)]"
      />
      <path d="M0 0 L46 -18 A 49 49 0 1 1 30 -39 Z" className="fill-[oklch(0.74_0.1_140)]" />
      <path
        d="M0 0 L-38 -22 M0 0 L-42 12 M0 0 L-14 42 M0 0 L22 36 M0 0 L-8 -43"
        className="stroke-[oklch(0.62_0.1_145)]"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </motion.svg>
  );
}

/**
 * Pond: koi in clear water. Sized by the shorter side of its tile, so it can be tall or wide: the
 * tile has to be a size container.
 */
export function CalmTaste({ word }: TasteSceneProps) {
  return (
    <span
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden bg-linear-to-b from-[oklch(0.95_0.028_180)] to-[oklch(0.84_0.05_200)] ${INK}`}
    >
      <Pad className="-top-[12cqmin] -right-[10cqmin] size-[46cqmin]" />
      <Pad className="-bottom-[14cqmin] -left-[12cqmin] size-[42cqmin]" />
      <span className="absolute top-1/2 left-1/2 block size-0">
        {[0, 1, 2].map((index) => (
          <motion.span
            key={index}
            variants={RIPPLE}
            custom={index}
            className="absolute -top-[48cqmin] -left-[48cqmin] block size-[96cqmin] rounded-full border-[0.8cqmin] border-[oklch(1_0_0/0.9)]"
          />
        ))}
        {SHOAL.map((fish) => (
          <motion.span key={fish.from} variants={SWIM} custom={fish} className="absolute block size-0">
            <span
              style={{
                width: `${fish.size}cqmin`,
                left: `${-fish.size / 2}cqmin`,
                top: `${-fish.radius - fish.size * 0.22}cqmin`,
              }}
              className="absolute block drop-shadow-[1.5cqmin_3cqmin_1cqmin_oklch(0.4_0.06_210/0.28)]"
            >
              <Koi isCoral={fish.isCoral} />
            </span>
          </motion.span>
        ))}
      </span>
      <span
        className={`absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[27cqmin] leading-none tracking-[-0.02em] ${SERIF}`}
      >
        {word}
      </span>
    </span>
  );
}
