'use client';

import { motion, useReducedMotion } from 'motion/react';

import { HUD, LINE_STROKE, MUTED } from './style';

const SWEEP_SECONDS = 5;

/** Rounded, so server and browser print the same numbers (their last float digits differ). */
function fixed(value: number): number {
  return Math.round(value * 100) / 100;
}
const MAX_BLIPS = 7;

type RadarProps = { blips: { label: string; size: number }[] };

/**
 * A radar with one blip per skill group. The sweep turns once every five seconds and each blip
 * flares as the beam crosses it, then fades: the flare is timed from the blip's own angle, so
 * nothing is measured while it runs. Groups with more skills sit further out. Decorative: the
 * skills are listed in full beside it. Still for reduced motion.
 */
export function Radar({ blips }: RadarProps) {
  const prefersReducedMotion = useReducedMotion();
  const moving = prefersReducedMotion === false;
  const shown = blips.slice(0, MAX_BLIPS);
  const largest = Math.max(1, ...shown.map((blip) => blip.size));

  return (
    <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[15rem]">
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full overflow-visible">
        {[96, 66, 36].map((radius) => (
          <circle key={radius} cx="100" cy="100" r={radius} fill="none" stroke={LINE_STROKE} />
        ))}
        <path d="M100 2V198M2 100H198" stroke={LINE_STROKE} strokeDasharray="2 4" />
        {Array.from({ length: 36 }, (_, index) => {
          const angle = (index * 10 * Math.PI) / 180;
          const inner = index % 3 === 0 ? 89 : 92;
          return (
            <line
              key={index}
              x1={fixed(100 + Math.sin(angle) * inner)}
              y1={fixed(100 - Math.cos(angle) * inner)}
              x2={fixed(100 + Math.sin(angle) * 96)}
              y2={fixed(100 - Math.cos(angle) * 96)}
              stroke={LINE_STROKE}
            />
          );
        })}
      </svg>
      <motion.div
        className="absolute inset-[2%] rounded-full bg-[conic-gradient(from_0deg,transparent_0deg_290deg,color-mix(in_oklch,var(--t-accent)_50%,transparent)_360deg)]"
        initial={{ rotate: 0 }}
        animate={moving ? { rotate: 360 } : undefined}
        transition={{ duration: SWEEP_SECONDS, repeat: Infinity, ease: 'linear' }}
      />
      {shown.map((blip, index) => {
        // Spread blips around the dial by the golden angle, so they never bunch up.
        const degrees = (index * 137.5 + 24) % 360;
        const radians = (degrees * Math.PI) / 180;
        const distance = 16 + (blip.size / largest) * 26;
        return (
          <span
            key={index}
            className="absolute flex items-center gap-1.5"
            style={{
              left: `${fixed(50 + Math.sin(radians) * distance)}%`,
              top: `${fixed(50 - Math.cos(radians) * distance)}%`,
            }}
          >
            <motion.span
              className="-mt-1 -ml-1 size-2 rounded-full bg-(--t-accent) shadow-[0_0_10px_var(--t-accent)]"
              initial={{ opacity: 0.75 }}
              animate={moving ? { opacity: [1, 0.2], scale: [1.5, 1] } : undefined}
              transition={{
                duration: SWEEP_SECONDS,
                repeat: Infinity,
                delay: fixed((degrees / 360) * SWEEP_SECONDS),
                ease: 'easeOut',
              }}
            />
            <span className={`${HUD} -mt-1 text-[0.5rem] whitespace-nowrap ${MUTED}`}>{blip.label}</span>
          </span>
        );
      })}
      <span className="absolute top-1/2 left-1/2 size-1.5 -translate-1/2 rounded-full bg-(--t-accent)" />
    </div>
  );
}
