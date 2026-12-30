'use client';

import { Send } from 'lucide-react';
import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

/** Where the light starts: the middle of the key, and how far it has to go to reach every corner. */
export type LaunchOrigin = { x: number; y: number; radius: number };

type LaunchShowProps = {
  slug: string;
  origin: LaunchOrigin;
  /** The sheet lifts, and the page is under it. */
  isLeaving: boolean;
};

/** The way of the plane, in the units of its drawing. */
const FLIGHT = 'M -40 520 C 180 560 300 420 420 330 S 640 150 560 90 S 400 130 470 230 S 780 260 1060 -40';

/** Pen strokes thrown from the middle: the angle of each one, and how far it goes. */
const STROKES = Array.from({ length: 18 }, (_, index) => ({
  angle: index * 20 + (index % 2) * 7,
  reach: 15 + (index % 3) * 5,
}));

const EASE = [0.65, 0, 0.2, 1] as const;

/**
 * Two and a half seconds for a page that has just gone live. Its colour floods the screen from the key, its
 * address stands there in full, and the sheet lifts off the page itself.
 */
export function LaunchShow({ slug, origin, isLeaving }: LaunchShowProps) {
  const at = `${origin.x}px ${origin.y}px`;

  return (
    <motion.div
      aria-hidden="true"
      initial={{ clipPath: `circle(40px at ${at})`, y: '0%' }}
      animate={{ clipPath: `circle(${origin.radius}px at ${at})`, y: isLeaving ? '-112%' : '0%' }}
      transition={{ clipPath: { duration: 0.75, ease: EASE }, y: { duration: 0.7, ease: EASE } }}
      className="absolute inset-0"
    >
      <div
        className={cn(
          '@container absolute inset-0 grid place-items-center overflow-hidden bg-brand text-brand-foreground transition-[border-radius] duration-500',
          isLeaving && 'rounded-b-[50%_14%]',
        )}
      >
        <svg
          viewBox="0 0 1000 600"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 size-full"
          fill="none"
        >
          <motion.path
            d={FLIGHT}
            stroke="currentColor"
            strokeOpacity={0.35}
            strokeWidth={2.5}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.7, delay: 0.3, ease: 'easeInOut' }}
          />
          <motion.g
            style={{ offsetPath: `path("${FLIGHT}")` }}
            initial={{ offsetDistance: '0%' }}
            animate={{ offsetDistance: '100%' }}
            transition={{ duration: 1.7, delay: 0.3, ease: 'easeInOut' }}
          >
            {/* The icon points up and to the right. The way it flies is to the right. */}
            <Send x={-24} y={-24} width={48} height={48} strokeWidth={1.5} className="rotate-45 fill-brand" />
          </motion.g>
        </svg>

        <span className="absolute top-1/2 left-1/2">
          {STROKES.map(({ angle, reach }, index) => (
            <span key={angle} className="absolute" style={{ rotate: `${angle}deg` }}>
              <motion.span
                initial={{ y: '-9rem', scaleY: 0, opacity: 0 }}
                animate={{ y: `-${reach + 6}rem`, scaleY: [0, 1, 0], opacity: [0, 1, 0] }}
                transition={{ duration: 1, delay: 0.62 + (index % 4) * 0.04, ease: 'easeOut' }}
                className="absolute -left-1 h-10 w-2 rounded-full bg-brand-foreground"
              />
            </span>
          ))}
        </span>

        <div className="relative w-full px-6 text-center">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.55 }}
            className="font-mono text-lg sm:text-2xl"
          >
            folix/
          </motion.p>
          <p
            // As large as the address allows on this screen.
            style={{ fontSize: `clamp(1.75rem, ${Math.round(140 / Math.max(6, slug.length))}cqw, 11rem)` }}
            className="flex justify-center font-display leading-[1.05] font-semibold tracking-tighter whitespace-nowrap"
          >
            {[...slug].map((letter, index) => (
              <motion.span
                key={index}
                initial={{ y: '0.6em', rotate: 14, opacity: 0 }}
                animate={{ y: 0, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 17, delay: 0.5 + index * 0.03 }}
              >
                {letter}
              </motion.span>
            ))}
          </p>
          <motion.p
            initial={{ opacity: 0, scale: 0.7, rotate: -9 }}
            animate={{ opacity: 1, scale: 1, rotate: -3 }}
            transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 1.05 }}
            className="mt-4 font-hand text-4xl sm:text-6xl"
          >
            is live
          </motion.p>
        </div>
      </div>
    </motion.div>
  );
}
