'use client';

import { motion, type MotionValue, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import type { PointerEvent } from 'react';

/** The first and last 15% are a resting zone, so the top and the end are easy to reach. */
const REST_ZONE = 0.15;

/**
 * Moving the pointer down an element looks further down the page inside it. Spread
 * `handlers` on the element that takes the pointer and give `progress` to `ScaledPreview`.
 * Mouse only: on a touch screen the same movement scrolls the page.
 */
export function usePreviewPeek() {
  const shouldReduceMotion = useReducedMotion();
  const target = useMotionValue(0);
  const progress = useSpring(target, { stiffness: 70, damping: 20, mass: 0.6 });

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (shouldReduceMotion || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    const at = (event.clientY - box.top) / box.height;
    target.set(Math.min(1, Math.max(0, (at - REST_ZONE) / (1 - 2 * REST_ZONE))));
  }

  return {
    progress,
    handlers: { onPointerMove: handlePointerMove, onPointerLeave: () => target.set(0) },
  };
}

/** How far down the page the peek is. Sits in a `relative` box inside a `group`. */
export function PeekMeter({ progress }: { progress: MotionValue<number> }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 right-2.5 h-20 w-1 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/20 opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:hidden"
    >
      <motion.span
        style={{ scaleY: progress }}
        className="block size-full origin-top rounded-full bg-brand"
      />
    </span>
  );
}
