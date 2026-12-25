'use client';

import NumberFlow from '@number-flow/react';
import { useEffect, useId, useRef, useState } from 'react';

import { findCrossing, getLayout, getRadius, MIDYEAR, type Sky } from './sky-data';

type DialProps = {
  sky: Sky;
  year: number;
  /** The trail under the pointer, named as well. */
  litId: string | null;
  isStill: boolean;
  onTurn: (year: number) => void;
};

/** Rings closer together than this leave no room for a name on each, in pixels. */
const READABLE = 14;

/**
 * What the sky says: the year at the top, and on every trail that passes under it the name of the
 * work, set along its curve. A native slider underneath turns the sky by keyboard.
 */
export function Dial({ sky, year, litId, isStill, onTurn }: DialProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const hold = ref.current?.parentElement?.parentElement;
    if (!hold) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: hold.offsetWidth, height: hold.offsetHeight }),
    );
    observer.observe(hold);
    return () => observer.disconnect();
  }, []);

  const crossing = findCrossing(sky, year + MIDYEAR);
  const layout = size ? getLayout(size.width, size.height, 0) : null;
  const count = sky.trails.length;
  const isRoomy = layout !== null && (layout.outer - layout.inner) / Math.max(1, count - 1) >= READABLE;

  return (
    <div ref={ref}>
      {layout ? (
        <svg aria-hidden="true" className="absolute overflow-visible" width="1" height="1">
          {sky.trails.map((trail, index) => (
            <RingLabel
              key={trail.targetId}
              text={trail.label}
              radius={getRadius(layout, index, count)}
              isShown={trail.targetId === litId || (isRoomy && crossing.includes(trail))}
              isLit={trail.targetId === litId}
            />
          ))}
        </svg>
      ) : null}
      <div className="absolute bottom-[calc(var(--outer)+0.9rem)] left-0 -translate-x-1/2 text-center">
        <label className="pointer-events-auto relative block rounded-md px-2 font-nova text-xl tabular-nums has-focus-visible:outline-2 has-focus-visible:outline-(--t-accent)">
          <span className="sr-only">Year</span>
          <input
            type="range"
            min={sky.first}
            max={sky.last}
            value={year}
            disabled={isStill}
            onChange={(event) => onTurn(event.currentTarget.valueAsNumber)}
            aria-valuetext={[year, ...crossing.map(({ label }) => label)].join(', ')}
            className="sr-only"
          />
          <span aria-hidden="true">
            <NumberFlow value={year} format={{ useGrouping: false }} />
          </span>
        </label>
        <span aria-hidden="true" className="mx-auto block h-2.5 w-px bg-current opacity-50" />
      </div>
    </div>
  );
}

type RingLabelProps = { text: string; radius: number; isShown: boolean; isLit: boolean };

/** A name written along its ring, starting at the top. An edge of night keeps star lines off it. */
function RingLabel({ text, radius, isShown, isLit }: RingLabelProps) {
  const id = useId();
  const r = Math.round(radius * 10) / 10;
  return (
    <g
      className={`transition-opacity duration-300 motion-reduce:transition-none ${isShown ? 'opacity-100' : 'opacity-0'}`}
    >
      <path id={id} d={`M0 ${-r}A${r} ${r} 0 1 1 ${-r} 0`} fill="none" />
      {/* Two layers, not one text with an edge: letter by letter, an edge covers the letter before. */}
      {[
        'fill-none stroke-[oklch(0.165_0.016_255)] stroke-[4px] [stroke-linejoin:round]',
        isLit ? 'fill-(--t-accent-text)' : 'fill-[oklch(0.86_0.013_90)]',
      ].map((paint, layer) => (
        <text key={layer} dy="-0.45em" className={`font-sans text-[0.75rem] @4xl:text-[0.8125rem] ${paint}`}>
          <textPath href={`#${id}`} startOffset="10">
            {text}
          </textPath>
        </text>
      ))}
    </g>
  );
}
