'use client';

import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef } from 'react';

import { FOCUS, MUTED } from './style';

/** How deep the pond is said to be at the bottom of the page, in metres. */
const DEEPEST = 6;

type DepthGaugeProps = { stops: readonly { id: string; title: string }[] };

/**
 * A measuring line down the side, and the page's navigation: a knot for each section, and a
 * paper boat's anchor that sinks as the page scrolls, reading how deep you are.
 */
export function DepthGauge({ stops }: DepthGaugeProps) {
  const columnRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: columnRef, offset: ['start start', 'end end'] });
  const sunk = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const top = useTransform(sunk, (at) => `${Math.round(Math.min(1, Math.max(0, at)) * 1000) / 10}%`);
  const reading = useTransform(sunk, (at) => `${(Math.min(1, Math.max(0, at)) * DEEPEST).toFixed(1)} m`);

  return (
    <div ref={columnRef} className="pointer-events-none absolute inset-y-0 right-7 z-20 hidden @6xl:block">
      <nav aria-label="Sections" className="pointer-events-auto sticky top-[calc(50svh-9rem)] mt-40 h-72 w-6">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 right-2.5 w-px bg-[oklch(0.25_0.04_215/0.35)]"
        />
        <ul className="flex h-full flex-col justify-between">
          {stops.map((stop) => (
            <li key={stop.id} className="flex justify-end">
              <a
                href={`#${stop.id}`}
                className={`group/knot relative flex size-5.5 items-center justify-center rounded-full ${FOCUS}`}
              >
                <span className="size-1.5 rounded-full bg-[oklch(0.25_0.04_215)] transition-transform duration-200 group-hover/knot:scale-[2]" />
                <span className="absolute right-full mr-2 translate-x-2 text-sm whitespace-nowrap opacity-0 transition-[opacity,translate] duration-200 group-hover/knot:translate-x-0 group-hover/knot:opacity-100 group-focus-visible/knot:translate-x-0 group-focus-visible/knot:opacity-100">
                  {stop.title}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <motion.span
          aria-hidden="true"
          style={{ top }}
          className="pointer-events-none absolute right-0.5 -mt-2 block size-4.5 rounded-[50%_50%_50%_0] border-2 border-[oklch(0.25_0.04_215)] bg-(--t-accent)"
        />
      </nav>
      <motion.p
        aria-hidden="true"
        className={`sticky top-[calc(50svh+10.5rem)] mt-4 w-full text-right text-xs tabular-nums ${MUTED}`}
      >
        {reading}
      </motion.p>
    </div>
  );
}
