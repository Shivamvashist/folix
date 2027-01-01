'use client';

import { motion, useReducedMotion } from 'motion/react';

/** A line of visits. Drawn by hand: it stands for a chart and is not one. */
const LINE =
  'M0 104 C20 96 28 108 46 92 S76 98 94 80 S122 96 142 72 S172 84 192 66 S224 74 240 52 S268 66 286 44 S318 54 336 34 S372 42 400 16';
/** From here on are the last 30 of the 90 days. */
const RECENT = 400 * (2 / 3);

/** The last month stands there. The two before it draw themselves in. */
export function StatsScene() {
  const shouldReduceMotion = useReducedMotion();
  return (
    <div className="absolute inset-0 flex flex-col justify-center px-[7cqw]">
      <svg viewBox="0 0 400 124" className="w-full overflow-visible">
        <defs>
          <linearGradient id="premium-stats" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={RECENT} y2="0">
            <stop offset="0" stopColor="var(--foil-3)" />
            <stop offset="0.5" stopColor="var(--foil-2)" />
            <stop offset="1" stopColor="var(--foil-1)" />
          </linearGradient>
          <clipPath id="premium-stats-before">
            <motion.rect
              y="-20"
              height="170"
              initial={shouldReduceMotion ? false : { x: RECENT, width: 0 }}
              whileInView={{ x: 0, width: RECENT }}
              viewport={{ once: true }}
              transition={{ duration: 1.5, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
            />
          </clipPath>
          <clipPath id="premium-stats-recent">
            <rect x={RECENT} y="-20" width={400 - RECENT + 10} height="170" />
          </clipPath>
        </defs>
        {[20, 62, 104].map((y) => (
          <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="var(--pass-foreground)" strokeOpacity="0.1" />
        ))}
        <line
          x1={RECENT}
          x2={RECENT}
          y1="0"
          y2="118"
          stroke="var(--pass-foreground)"
          strokeOpacity="0.35"
          strokeDasharray="3 4"
        />
        <g fill="none" strokeWidth="4" strokeLinecap="round">
          <path d={LINE} clipPath="url(#premium-stats-recent)" stroke="var(--pass-foreground)" />
          <path d={LINE} clipPath="url(#premium-stats-before)" stroke="url(#premium-stats)" />
        </g>
      </svg>
      <div className="mt-3 grid grid-cols-[2fr_1fr] font-mono text-xs text-pass-muted">
        <span>the 60 days before</span>
        <span className="text-right">30 days</span>
      </div>
    </div>
  );
}
