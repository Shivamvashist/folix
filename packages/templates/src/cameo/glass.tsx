'use client';

import { useId, useState } from 'react';

import { FOCUS } from './style';

const SIPS = 4;

/** A glass of tea next to the introduction. Every press is a sip, and an empty glass fills up again. */
export function Glass({ isStill = false }: { isStill?: boolean }) {
  const clipId = useId();
  const [sips, setSips] = useState(0);
  const isEmpty = sips === SIPS;
  const level = 25 + (sips / SIPS) * 47;
  return (
    <button
      type="button"
      disabled={isStill}
      aria-label={isEmpty ? 'Fill the glass' : 'Take a sip of tea'}
      onClick={() => setSips((count) => (count >= SIPS ? 0 : count + 1))}
      className={`group/glass block w-20 shrink-0 cursor-pointer rounded-xl disabled:cursor-default @4xl:w-24 ${FOCUS}`}
    >
      <svg
        viewBox="0 0 80 112"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="block w-full origin-bottom transition-transform duration-300 ease-out motion-safe:group-active/glass:-rotate-8"
      >
        <g className={`transition-opacity duration-700 ${isEmpty ? 'opacity-0' : ''}`}>
          {['M31 27c-5-5 4-8 0-14 -2.500-4 0-7 2-9', 'M47 27c-5-5 4-8 0-14 -2.500-4 0-7 2-9'].map(
            (d, index) => (
              <path
                key={d}
                d={d}
                pathLength={1}
                strokeDasharray="0.55 0.45"
                style={{ animationDelay: `${index * -1.3}s` }}
                className="opacity-70 motion-safe:animate-steam"
              />
            ),
          )}
        </g>
        <g transform="translate(0 34)">
          <clipPath id={clipId}>
            <path d="M15 4h50l-6.500 66c-.3 3-2 4-4.500 4H26c-2.500 0-4.200-1-4.500-4L15 4Z" />
          </clipPath>
          <g clipPath={`url(#${clipId})`}>
            <rect
              x="8"
              y="0"
              width="64"
              height="80"
              stroke="none"
              fill="var(--t-accent)"
              style={{ transform: `translateY(${level - 12}px)` }}
              className="transition-transform duration-700 ease-out motion-reduce:transition-none"
            />
          </g>
          <path d="M14 3.500c17-1 35-.6 52 0l-7 66.500c-.3 3-2 4.200-4.500 4.200-9.500.4-19 .4-28.500 0-2.500 0-4-1.200-4.400-4.200L14 3.500Z" />
          <path d="M20.500 16l3.800 38" className="opacity-50" />
        </g>
      </svg>
    </button>
  );
}
