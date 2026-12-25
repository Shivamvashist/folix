'use client';

import { motion, useAnimate, useReducedMotion, useScroll, useTransform } from 'motion/react';
import type { MotionValue } from 'motion/react';
import { useRef } from 'react';

import { FOCUS } from './style';

const MOST_LEAVES = 7;

/** Up the stem, left and right in turn. */
function toPlace(index: number, count: number) {
  const at = (index + 1) / count;
  return { y: 84 - at * 64, x: 45 + Math.sin(at * 3.4) * 4, side: index % 2 ? 1 : -1, from: at * 0.8 };
}

function Leaf({ index, count, growth }: { index: number; count: number; growth: MotionValue<number> }) {
  const { x, y, side, from } = toPlace(index, count);
  const scale = useTransform(growth, [from, from + 0.2], [0, 1]);
  return (
    <motion.g
      style={{ scale, originX: `${x}px`, originY: `${y}px`, transformBox: 'view-box' }}
      className="motion-reduce:transform-none!"
    >
      <path
        d={`M${x} ${y}c${side * 5}-11 ${side * 15}-14 ${side * 25}-11 ${side * -2} 10 ${side * -12} 16 ${side * -25} 11Z`}
        fill="var(--t-accent)"
      />
      <path d={`M${x} ${y}c${side * 7}-4 ${side * 11}-6 ${side * 16}-7.500`} />
    </motion.g>
  );
}

/** A plant with one leaf for every role. It grows as its section comes into view and sways when touched. */
export function Plant({ roles, isStill = false }: { roles: number; isStill?: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [stemRef, animate] = useAnimate<SVGGElement>();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'start 0.3'] });
  const full = useTransform(() => 1);
  const growth = isStill ? full : scrollYProgress;
  const count = Math.min(MOST_LEAVES, Math.max(2, roles));

  function sway() {
    if (!shouldReduceMotion)
      void animate(stemRef.current, { rotate: [0, 9, -7, 4, -2, 0] }, { duration: 1.1, ease: 'easeOut' });
  }

  return (
    <button
      ref={ref}
      type="button"
      disabled={isStill}
      aria-label="Touch the plant"
      onClick={sway}
      onPointerEnter={isStill ? undefined : sway}
      className={`block w-20 shrink-0 cursor-pointer rounded-xl disabled:cursor-default @4xl:w-28 ${FOCUS}`}
    >
      <svg
        viewBox="0 0 90 122"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="block w-full overflow-visible"
      >
        <g ref={stemRef} style={{ transformOrigin: '45px 90px', transformBox: 'view-box' }}>
          <motion.path
            d="M45 90c-1-14 5-24 4-38s-5-20-3-34"
            style={{ pathLength: growth }}
            className="motion-reduce:[stroke-dasharray:none]!"
          />
          {Array.from({ length: count }, (_, index) => (
            <Leaf key={index} index={index} count={count} growth={growth} />
          ))}
        </g>
        <path
          d="M24 90.500c14-1 28-.8 42 0l-4.500 27c-.4 2-1.500 2.800-3.500 2.800H32c-2 0-3.200-.8-3.500-2.800L24 90.500Z"
          className="fill-[oklch(0.955_0.007_85)]"
        />
        <path d="M20.500 90.500c16-1.200 33-1 49.500 0" />
      </svg>
    </button>
  );
}
