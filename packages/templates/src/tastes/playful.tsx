'use client';

import { motion, type Variants } from 'motion/react';

import { getAvatarUrl } from '../cameo/avatars';
import { LOUD } from '../cameo/style';
import type { TasteSceneProps } from './taste';

/** The shoulders reach below the tile, so a jump never shows where they end. */
const HEAD: Variants = {
  rest: { y: '9%', rotate: 0, scaleX: 1, scaleY: 1 },
  hover: { y: '1%', rotate: -5, transition: { type: 'spring', stiffness: 320, damping: 14 } },
  picked: {
    y: ['1%', '12%', '-15%', '5%', '2%'],
    rotate: [0, 0, 6, 0, 0],
    scaleX: [1, 1.1, 0.94, 1.08, 1],
    scaleY: [1, 0.84, 1.1, 0.92, 1],
    transition: { duration: 0.8, times: [0, 0.18, 0.48, 0.78, 1], ease: 'easeInOut' },
  },
};

const LETTER: Variants = {
  rest: { y: '0%' },
  hover: (index: number) => ({
    y: ['0%', '-14%', '0%'],
    transition: { delay: index * 0.035, duration: 0.4 },
  }),
  // They hop when the character lands.
  picked: (index: number) => ({
    y: ['0%', '-26%', '0%'],
    transition: { delay: 0.5 + Math.abs(index - 3) * 0.03, duration: 0.36 },
  }),
};

const HELLO: Variants = {
  rest: { scale: 0, rotate: 20 },
  hover: { scale: 0, rotate: 20 },
  picked: { scale: 1, rotate: -8, transition: { delay: 0.28, type: 'spring', stiffness: 420, damping: 15 } },
};

/** Cameo: somebody is in there, and pleased to see you. */
export function PlayfulTaste({ word }: TasteSceneProps) {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden bg-(--t-accent) text-(--t-on-accent)"
    >
      <span
        className={`absolute inset-x-0 top-[9cqi] flex justify-center text-[29cqi] leading-none [font-stretch:62%] ${LOUD}`}
      >
        {[...word].map((letter, index) => (
          <motion.span key={index} variants={LETTER} custom={index}>
            {letter}
          </motion.span>
        ))}
      </span>
      <motion.span
        variants={HEAD}
        className="absolute -bottom-[18cqi] left-1/2 -ml-[52cqi] block size-[104cqi] origin-bottom"
      >
        {/* A small file already, so there is nothing for next/image to do. */}
        <img
          src={getAvatarUrl('bucket')}
          alt=""
          draggable={false}
          className="size-full object-contain object-bottom"
        />
      </motion.span>
      <motion.span
        variants={HELLO}
        className="absolute top-[36cqi] right-[4cqi] origin-bottom-left rounded-[5cqi] rounded-bl-none bg-[oklch(0.985_0.004_85)] px-[4.5cqi] py-[2.5cqi] text-[8cqi] leading-none font-semibold text-[oklch(0.2_0.008_70)]"
      >
        hey!
      </motion.span>
    </span>
  );
}
