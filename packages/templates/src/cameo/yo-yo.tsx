'use client';

import {
  animate,
  type AnimationPlaybackControls,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { useEffect, useRef } from 'react';

import { FOCUS } from './style';

/** The length of string when it hangs, and how far it drops, in the drawing's units. */
const REST = 58;
const DROP = 150;
const SECONDS = 1.35;

/** How far down it is: it falls, comes back a little slower, and ends with a small bounce. */
function getDepth(at: number): number {
  if (at < 0.42) return (at / 0.42) ** 1.7;
  if (at < 0.86) return 1 - ((at - 0.42) / 0.44) ** 1.4;
  return 0.09 * Math.sin(((at - 0.86) / 0.14) * Math.PI);
}

/** A yo-yo on the line above the skills. Press it and it runs down its string and back up. */
export function YoYo({ isStill = false }: { isStill?: boolean }) {
  const shouldReduceMotion = useReducedMotion();
  const drop = useRef<AnimationPlaybackControls | null>(null);
  const length = useMotionValue(REST);
  const turn = useTransform(length, (long) => (long - REST) * 9);
  const swing = useMotionValue(0);
  const string = useTransform(length, (long) => `M50 0V${long}`);

  useEffect(() => () => drop.current?.stop(), []);

  function play() {
    if (shouldReduceMotion || drop.current) return;
    drop.current = animate(0, 1, {
      duration: SECONDS,
      ease: 'linear',
      onUpdate: (at) => {
        length.set(REST + (DROP - REST) * getDepth(at));
        swing.set(Math.sin(at * 9) * 4 * (1 - at));
      },
      onComplete: () => {
        drop.current = null;
      },
    });
  }

  return (
    <button
      type="button"
      disabled={isStill}
      aria-label="Play with the yo-yo"
      onClick={play}
      className={`relative -mb-24 block w-24 shrink-0 cursor-pointer self-start rounded-xl disabled:cursor-default @4xl:w-28 ${FOCUS}`}
    >
      <motion.svg
        viewBox="0 0 100 120"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ rotate: swing, transformOrigin: '50% 0%' }}
        className="block w-full overflow-visible"
      >
        <path d="M38 1.500h24" />
        <motion.path d={string} strokeWidth="1.8" />
        <motion.g style={{ y: length }}>
          <motion.g style={{ rotate: turn, transformBox: 'view-box', originX: '50px', originY: '0px' }}>
            <circle cx="50" cy="0" r="21" fill="var(--t-accent)" />
            <circle cx="50" cy="0" r="13.5" />
            <path d="M42.5 -5.500a9.5 9.5 0 0 1 6-4" />
            <circle cx="50" cy="0" r="3.2" fill="currentColor" />
          </motion.g>
        </motion.g>
      </motion.svg>
    </button>
  );
}
