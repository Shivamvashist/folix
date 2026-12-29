'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import { getFirstName } from '../parts';
import type { Rect } from './use-camera';

/**
 * A cursor with the owner's first name that drifts from frame to frame, the way a collaborator's
 * pointer moves around a shared design file. It lives on the board, so it moves with the camera.
 * Decoration only: hidden from assistive technology, and left out for reduced motion.
 */
export function GuestCursor({ name, rects }: { name: string; rects: Record<string, Rect> }) {
  const prefersReducedMotion = useReducedMotion();
  const ids = Object.keys(rects);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || ids.length < 2) return;
    const timer = window.setInterval(() => setStep((value) => value + 1), 4200);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, ids.length]);

  const firstName = getFirstName(name);
  const rect = rects[ids[step % Math.max(1, ids.length)] ?? ''];
  if (prefersReducedMotion || !rect || firstName === '') return null;

  // On the frame's bottom edge, a little different each visit, so the name label hangs in the
  // gap between frames and never covers the owner's text.
  const along = [0.78, 0.3, 0.62, 0.86][step % 4] ?? 0.7;
  const target = { x: rect.x + rect.width * along, y: rect.y + rect.height - 8 };

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 z-10"
      initial={false}
      animate={target}
      transition={{ type: 'spring', stiffness: 26, damping: 11, mass: 1.3 }}
    >
      <svg width="22" height="22" viewBox="0 0 22 22" className="drop-shadow-md">
        <path
          d="M3 2l16 8.5-7 1.5-3.5 6.5z"
          fill="var(--t-accent)"
          stroke="white"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span className="ml-4 inline-block -translate-y-1 rounded-full rounded-tl-none bg-(--t-accent) px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-(--t-on-accent) shadow-md">
        {firstName}
      </span>
    </motion.div>
  );
}
