'use client';

import { motion, useInView, useReducedMotion } from 'motion/react';
import { useRef, useState } from 'react';

const SHAPES = [
  '58% 42% 47% 53% / 52% 55% 45% 48%',
  '45% 55% 55% 45% / 56% 46% 54% 44%',
  '52% 48% 40% 60% / 46% 52% 48% 54%',
];

type StoneProps = { order: number; label: string; isLast: boolean; isStill: boolean };

/**
 * A stepping stone, and the current that runs from it to the next. The stone rocks under the
 * pointer and sends out a ring. Decorative: the dates are written beside it.
 */
export function Stone({ order, label, isLast, isStill }: StoneProps) {
  const shouldReduceMotion = useReducedMotion();
  const isCalm = isStill || Boolean(shouldReduceMotion);
  const rootRef = useRef<HTMLDivElement>(null);
  const isFlowing = useInView(rootRef) && !isCalm;
  const [rings, setRings] = useState(0);
  const isRight = order % 2 === 1;
  const bend = isRight ? 'M66 0 C66 45 34 55 34 100' : 'M34 0 C34 45 66 55 66 100';

  return (
    <div ref={rootRef} aria-hidden="true" className="relative h-full">
      {isLast ? null : (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute top-8 left-0 h-[calc(100%+3.5rem)] w-full overflow-visible @3xl:top-14"
        >
          <motion.path
            d={bend}
            fill="none"
            stroke="oklch(1 0 0 / 0.8)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="2 12"
            vectorEffect="non-scaling-stroke"
            animate={{ strokeDashoffset: isFlowing ? [0, -28] : 0 }}
            transition={isFlowing ? { duration: 2.4, repeat: Infinity, ease: 'linear' } : { duration: 0 }}
          />
        </svg>
      )}
      <div
        onPointerEnter={() => setRings((count) => count + 1)}
        className={`relative size-16 -translate-x-1/2 @3xl:size-28 ${isRight ? 'left-[66%]' : 'left-[34%]'}`}
      >
        {rings > 0 && !isCalm ? (
          <motion.span
            key={rings}
            initial={{ opacity: 0.9, scale: 0.9 }}
            animate={{ opacity: 0, scale: 1.7 }}
            transition={{ duration: 1.3, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full border-2 border-white"
          />
        ) : null}
        <motion.span
          whileHover={isCalm ? undefined : { y: 4, rotate: isRight ? -7 : 7 }}
          transition={{ type: 'spring', stiffness: 220, damping: 8 }}
          style={{ borderRadius: SHAPES[order % SHAPES.length] }}
          className="absolute inset-0 grid place-items-center bg-[linear-gradient(150deg,oklch(0.96_0.008_190),oklch(0.83_0.018_205))] text-xs text-[oklch(0.36_0.03_215)] tabular-nums shadow-[inset_-5px_-8px_14px_oklch(0.42_0.06_210/0.16),0_0_0_3px_oklch(1_0_0/0.35),10px_18px_16px_oklch(0.42_0.06_210/0.24)] @3xl:text-base"
        >
          {label}
        </motion.span>
      </div>
    </div>
  );
}
