'use client';

import { motion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { FOCUS } from './style';

const HIDES_MS = 1700;

/**
 * A snail on the line between two sections. It crosses the page as fast as the page is scrolled,
 * leaves a trail, and goes into its shell for a moment when it is touched.
 */
export function Snail({ isStill = false }: { isStill?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [isHiding, setIsHiding] = useState(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.98', 'end 0.05'] });
  const along = useTransform(scrollYProgress, [0, 1], ['4%', '88%']);
  const ahead = useTransform(scrollYProgress, [0, 1], ['inset(0 96% 0 0)', 'inset(0 12% 0 0)']);
  // It pulls itself along: long, short, long.
  const stretch = useTransform(scrollYProgress, (at) => 1 + 0.07 * Math.sin(at * 70));

  useEffect(() => {
    if (!isHiding) return;
    const timer = setTimeout(() => setIsHiding(false), HIDES_MS);
    return () => clearTimeout(timer);
  }, [isHiding]);

  const ease = 'transition-transform duration-300 ease-out motion-reduce:transition-none';
  return (
    <div ref={ref} className="relative mt-20 h-14 overflow-x-clip border-b border-current @4xl:mt-28">
      <motion.span
        aria-hidden="true"
        style={{ clipPath: isStill ? 'inset(0 70% 0 0)' : ahead }}
        className="absolute inset-x-0 bottom-[5px] h-0 border-b-[3px] border-dotted border-(--t-accent-text) opacity-60"
      />
      {/* As wide as the line, so a share of its own width is a share of the way. */}
      <motion.div style={{ x: isStill ? '30%' : along }} className="pointer-events-none absolute inset-0">
        <button
          type="button"
          aria-label="Touch the snail"
          disabled={isStill}
          onClick={() => setIsHiding(true)}
          className={`pointer-events-auto absolute -bottom-px left-0 block w-[5.25rem] origin-bottom cursor-pointer rounded-lg disabled:cursor-default ${FOCUS}`}
        >
          <motion.svg
            viewBox="0 0 92 56"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ scaleX: stretch }}
            className="block w-full origin-left motion-reduce:transform-none!"
          >
            <g className={`origin-[46px_54px] ${ease} ${isHiding ? 'scale-x-[0.35]' : ''}`}>
              <path d="M3 54.5c9-1 16-5 24-6.5M3 54.5h66c10 0 14.5-8 14-20-.2-6-9-6.5-10.5-.5C71 40 68 45 60 46" />
              <g className={`origin-[79px_32px] ${ease} ${isHiding ? 'scale-y-0' : ''}`}>
                <path d="M76.5 29.500c-.8-6-1.2-9-3.5-13.500M82 30c1.5-5 3-8 6.5-11" />
                <circle cx="72.6" cy="14.5" r="1.7" fill="currentColor" />
                <circle cx="89" cy="17.6" r="1.7" fill="currentColor" />
              </g>
            </g>
            <path
              d="M20 45.500C13 32 21 13.5 39 13c17-.4 27 14 22.5 28.5-1.5 4.5-5 6.5-10 6.500H28c-4 0-6.5-.5-8-2.500Z"
              fill="var(--t-accent)"
            />
            <path d="M57 37c1.5-9-5.5-17-15-16.5-9 .5-14.5 8-12.5 15.5 1.8 6.5 9.5 8.5 14 4.5 3.5-3.2 2.5-9-1.5-10.5-3-1-6 1-5.5 4" />
          </motion.svg>
        </button>
      </motion.div>
    </div>
  );
}
