'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { CSSProperties } from 'react';

import { seeded } from './style';

/** Stars as gradients on two layers: one element each, however many stars. */
function starLayer(seed: number, count: number, size: number): string {
  const random = seeded(seed);
  return Array.from({ length: count }, () => {
    const x = (random() * 100).toFixed(2);
    const y = (random() * 100).toFixed(2);
    const alpha = (0.35 + random() * 0.6).toFixed(2);
    return `radial-gradient(${size}px ${size}px at ${x}% ${y}%, oklch(0.97 0.02 230 / ${alpha}), transparent)`;
  }).join(', ');
}

const STILL_STARS: CSSProperties = { backgroundImage: starLayer(7, 90, 1) };
const BRIGHT_STARS: CSSProperties = { backgroundImage: starLayer(19, 22, 2) };

/**
 * Nova's background: a still star field, a few brighter stars that breathe, a soft nebula in
 * the accent and a perspective grid that drifts toward the viewer at the bottom. Everything
 * is gradients and transforms, so it costs almost nothing to draw. Still for reduced motion.
 */
export function Backdrop() {
  const prefersReducedMotion = useReducedMotion();
  const moving = prefersReducedMotion === false;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={STILL_STARS} />
      <motion.div
        className="absolute inset-0"
        style={BRIGHT_STARS}
        initial={{ opacity: 0.9 }}
        animate={moving ? { opacity: [0.9, 0.35, 0.9] } : undefined}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="absolute -top-1/4 left-1/2 h-[70%] w-[90%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--t-accent)_16%,transparent),transparent)]" />
      <div className="absolute inset-x-0 bottom-0 h-[38%] [perspective:420px]">
        <motion.div
          className="absolute inset-x-[-40%] bottom-0 h-full origin-bottom [transform:rotateX(64deg)] [background-image:linear-gradient(color-mix(in_oklch,var(--t-accent)_38%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_oklch,var(--t-accent)_38%,transparent)_1px,transparent_1px)] [mask-image:linear-gradient(to_top,black,transparent_85%)] [background-size:56px_56px]"
          initial={{ backgroundPositionY: '0px' }}
          animate={moving ? { backgroundPositionY: ['0px', '56px'] } : undefined}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    </div>
  );
}
