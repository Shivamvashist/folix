'use client';

import { type CSSProperties, useEffect, useRef } from 'react';

import type { FittedName } from '../fit-name';
import { useInstrument } from './instrument-context';
import { LOUD } from './style';

/** The name from edge to edge. A letter jumps when the string in front of it is plucked. */
export function Name({ name, narrow, wide }: { name: string; narrow: FittedName; wide: FittedName }) {
  return (
    <h1 className={LOUD}>
      <span className="sr-only">{name}</span>
      <Lines fitted={narrow} className="text-[length:var(--size)] @3xl:hidden" />
      <Lines
        fitted={wide}
        className="hidden text-[length:min(var(--size),max(10cqi/var(--lines),(100svh-28.5rem)/var(--lines)))] @3xl:block"
      />
    </h1>
  );
}

function Lines({ fitted, className }: { fitted: FittedName; className: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { listen } = useInstrument();

  useEffect(
    () =>
      listen((place) => {
        const root = ref.current;
        if (!root || root.offsetWidth === 0) return;
        const page = root.closest('[data-page]')?.getBoundingClientRect();
        if (!page) return;
        const x = page.left + place * page.width;
        for (const letter of root.querySelectorAll<HTMLElement>('[data-letter]')) {
          const box = letter.getBoundingClientRect();
          if (x < box.left || x > box.right || box.bottom < 0) continue;
          letter.animate(
            [
              { transform: 'scaleY(1)' },
              { transform: 'scaleY(1.09)', offset: 0.18 },
              { transform: 'scaleY(0.965)', offset: 0.45 },
              { transform: 'scaleY(1.02)', offset: 0.72 },
              { transform: 'scaleY(1)' },
            ],
            { duration: 520, easing: 'ease-out' },
          );
        }
      }),
    [listen],
  );

  return (
    <span
      ref={ref}
      aria-hidden="true"
      style={{ '--size': `${fitted.size}cqi`, '--lines': fitted.lines.length } as CSSProperties}
      className={`block whitespace-nowrap ${className}`}
    >
      {fitted.lines.map((line, index) => (
        <span key={index} className="block">
          {[...line].map((letter, at) => (
            <span key={at} data-letter="" className="inline-block origin-bottom whitespace-pre">
              {letter}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
