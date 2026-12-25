'use client';

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import type { PointerEvent, ReactNode } from 'react';

import { FOCUS } from './style';

const HOLES = [
  [40, 40],
  [60, 40],
  [40, 60],
  [60, 60],
] as const;
const SPRING = { stiffness: 260, damping: 17 };

/**
 * The way to get in touch: a coat button sewn on by hand. It is only held in the middle, so it
 * tips towards whatever leans on it, and gives when pressed.
 */
export function SewnButton({ href, children }: { href: string; children: ReactNode }) {
  const shouldReduceMotion = useReducedMotion();
  const tiltX = useSpring(useMotionValue(0), SPRING);
  const tiltY = useSpring(useMotionValue(0), SPRING);
  const shadowX = useTransform(tiltY, (tilt) => -tilt * 0.35);

  function handleMove(event: PointerEvent<HTMLAnchorElement>) {
    if (shouldReduceMotion || event.pointerType === 'touch') return;
    const box = event.currentTarget.getBoundingClientRect();
    const disc = Math.min(box.width, box.height);
    tiltY.set(clamp((event.clientX - box.left - disc / 2) / disc) * 26);
    tiltX.set(clamp((event.clientY - box.top - disc / 2) / disc) * -26);
  }
  function handleLeave() {
    tiltX.set(0);
    tiltY.set(0);
  }

  return (
    <a
      href={href}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`group/button inline-flex max-w-full items-center gap-5 rounded-full ${FOCUS}`}
    >
      <span aria-hidden="true" className="relative block size-24 shrink-0 [perspective:28rem] @3xl:size-28">
        <motion.span
          style={{ x: shadowX }}
          className="absolute inset-1 translate-y-2.5 rounded-full bg-[oklch(0.25_0.03_265/0.32)] blur-md transition-[translate] duration-150 group-active/button:translate-y-1"
        />
        <motion.span style={{ rotateX: tiltX, rotateY: tiltY }} className="absolute inset-0 block">
          <svg
            viewBox="0 0 100 100"
            className="size-full transition-transform duration-150 ease-out group-active/button:scale-[0.95] motion-reduce:transition-none"
          >
            <circle cx="50" cy="50" r="49" fill="var(--t-accent)" />
            <circle cx="50" cy="50" r="48" fill="none" stroke="oklch(1 0 0 / 0.55)" strokeWidth="2" />
            <circle cx="50" cy="51.5" r="37" fill="oklch(0.25 0.03 265 / 0.2)" />
            <circle cx="50" cy="50.5" r="36" fill="color-mix(in oklab, var(--t-accent), white 14%)" />
            {HOLES.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="5.6" fill="oklch(0.25 0.03 265)" />
            ))}
            <g stroke="oklch(0.95 0.012 90)" strokeWidth="3.4" strokeLinecap="round">
              <path d="M40 40 L60 60 M41.6 38.4 L61.6 58.4" />
              <path d="M60 40 L40 60 M61.6 41.6 L41.6 61.6" />
            </g>
          </svg>
        </motion.span>
      </span>
      {children}
    </a>
  );
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value * 2));
