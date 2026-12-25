'use client';

import { motion, type MotionValue, useTransform } from 'motion/react';
import { type PointerEvent, type ReactNode, useId } from 'react';

import { FILM } from './style';

export type SheetSize = { width: number; height: number };

type GlassProps = {
  /** Where the middle of the glass lies over the sheet, in pixels. */
  x: MotionValue<number>;
  y: MotionValue<number>;
  /** The point of the sheet that shows in the middle of the lens: at rest, not always the same. */
  lookX: MotionValue<number>;
  lookY: MotionValue<number>;
  /** Width of the lens, in pixels. */
  lens: number;
  magnify: number;
  sheet: SheetSize;
  /** Engraved around the rim. */
  engraving: string;
  /** The sheet again, laid out `magnify` times larger. */
  children: ReactNode;
  /** Width of the rim around the lens, in pixels. */
  rim: number;
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (event: PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (event: PointerEvent<HTMLDivElement>) => void;
};

/**
 * The magnifying glass. The lens holds a larger drawing of the sheet and slides it the other way
 * as the glass moves, so under a hand what shows is exactly what lies underneath. A mouse passes
 * through it to the frames below; a finger picks it up.
 */
export function Glass({
  x,
  y,
  lookX,
  lookY,
  lens,
  rim,
  magnify,
  sheet,
  engraving,
  children,
  ...handlers
}: GlassProps) {
  const rimId = useId();
  const innerX = useTransform(lookX, (at) => lens / 2 - at * magnify);
  const innerY = useTransform(lookY, (at) => lens / 2 - at * magnify);
  // The rim rolls a little as the glass is slid along, as a round thing would.
  const roll = useTransform(x, (at) => at * 0.1 - 60);
  const outer = lens + rim * 2;
  const path = outer / 2 - rim * 0.68;

  return (
    <motion.div
      aria-hidden="true"
      {...handlers}
      className="pointer-events-none absolute top-0 left-0 z-10 touch-none rounded-full pointer-coarse:pointer-events-auto"
      style={{ x, y, width: outer, height: outer, marginTop: -outer / 2, marginLeft: -outer / 2 }}
    >
      <div className="absolute inset-1 translate-x-3 translate-y-6 rounded-full bg-[oklch(0.16_0.04_262/0.5)] blur-xl" />
      <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_210deg,oklch(0.42_0.02_262),oklch(0.2_0.02_262)_18%,oklch(0.5_0.02_262)_34%,oklch(0.18_0.02_262)_52%,oklch(0.36_0.02_262)_70%,oklch(0.17_0.02_262)_86%,oklch(0.42_0.02_262))] shadow-[inset_0_1px_1px_oklch(1_0_0/0.35),inset_0_-1px_2px_oklch(0_0_0/0.6)]" />
      <motion.svg
        viewBox={`0 0 ${outer} ${outer}`}
        style={{ rotate: roll }}
        className="absolute inset-0 size-full"
      >
        <defs>
          <path
            id={rimId}
            d={`M ${outer / 2} ${outer / 2 - path} A ${path} ${path} 0 1 1 ${outer / 2 - 0.01} ${outer / 2 - path}`}
          />
        </defs>
        <text
          style={{ fontSize: rim * 0.5 }}
          className="fill-[oklch(0.8_0.012_262)] tracking-[0.2em] uppercase"
        >
          <textPath href={`#${rimId}`}>{engraving}</textPath>
        </text>
      </motion.svg>
      <div
        className="absolute overflow-hidden rounded-full"
        style={{ inset: rim, background: FILM, boxShadow: '0 0 0 1.5px oklch(0.14 0.02 262)' }}
      >
        <motion.div
          className="@container absolute top-0 left-0"
          style={{ x: innerX, y: innerY, width: sheet.width * magnify, height: sheet.height * magnify }}
        >
          {children}
        </motion.div>
        <div className="absolute inset-0 rounded-full shadow-[inset_0_0_26px_oklch(0.12_0.04_262/0.75),inset_0_0_0_1px_oklch(0.85_0.09_200/0.35)]" />
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(120%_90%_at_24%_8%,oklch(1_0_0/0.24),transparent_38%),radial-gradient(90%_60%_at_80%_104%,oklch(0.85_0.08_220/0.2),transparent_60%)]" />
      </div>
    </motion.div>
  );
}
