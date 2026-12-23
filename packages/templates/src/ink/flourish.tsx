'use client';

import { motion, useReducedMotion } from 'motion/react';

import { LINE_FILL } from './style';

const EASE = [0.65, 0, 0.35, 1] as const;

/**
 * The hand drawn stroke under the owner's name, written once when the page opens. Always the
 * same motion component, with a zero length transition for reduced motion, so the server and
 * the browser render the same markup.
 */
export function SignatureStroke() {
  const prefersReducedMotion = useReducedMotion();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 24"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -bottom-3 left-0 h-5 w-[min(100%,20rem)] overflow-visible"
    >
      <motion.path
        d="M3 15 C 60 6, 120 20, 180 11 S 280 6, 316 12"
        fill="none"
        stroke="var(--t-accent)"
        strokeWidth="3.2"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 1.1, delay: 0.35, ease: EASE }}
      />
    </svg>
  );
}

/** A hairline that draws itself from the left when it scrolls into view. */
export function DrawnRule({ className = '' }: { className?: string }) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.span
      aria-hidden="true"
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.9, ease: EASE }}
      className={`block h-px origin-left ${LINE_FILL} ${className}`}
    />
  );
}
