'use client';

import { useReducedMotion } from 'motion/react';
import { type PointerEvent, useRef } from 'react';

/** How far the glass reaches along the line, in letters' widths, and how much it enlarges. */
const REACH = 2.4;
const GAIN = 0.5;

/**
 * A line of text that swells under the pointer as if a glass were passed over it. Every letter
 * stands on the same line and only grows upwards. Copying and reading it aloud work as usual,
 * because the letters are still one piece of text.
 */
export function Magnified({ text }: { text: string }) {
  const shouldReduceMotion = useReducedMotion();
  const lineRef = useRef<HTMLSpanElement>(null);

  function shape(pointerX: number | null) {
    const line = lineRef.current;
    if (!line) return;
    const letters = [...line.children] as HTMLElement[];
    const size = parseFloat(getComputedStyle(line).fontSize) * 0.55;
    // Read every place before moving anything, so the page is only laid out once.
    const places = letters.map((letter) => letter.offsetLeft + letter.offsetWidth / 2);
    const left = line.getBoundingClientRect().left;
    if (pointerX === null) {
      for (const letter of letters) letter.style.scale = letter.style.translate = '';
      return;
    }
    const distances = places.map((place) => (place - (pointerX - left)) / (size * REACH));
    // Letters move aside by as much as the ones between them and the glass have grown. The first
    // letter stays where it is, so the line only ever gets longer to the right.
    const shift = (distance: number) => Math.tanh(distance * 1.2) * 0.9 * GAIN * size * REACH;
    const start = shift(distances[0] ?? 0);
    letters.forEach((letter, index) => {
      const distance = distances[index] ?? 0;
      letter.style.scale = String(1 + GAIN * Math.exp(-distance * distance));
      letter.style.translate = `${shift(distance) - start}px 0`;
    });
  }

  function handleMove(event: PointerEvent) {
    if (event.pointerType === 'mouse' && !shouldReduceMotion) shape(event.clientX);
  }

  return (
    <>
      <span className="sr-only">{text}</span>
      <span
        ref={lineRef}
        aria-hidden="true"
        onPointerMove={handleMove}
        onPointerLeave={() => shape(null)}
        className="relative inline-block max-w-full [overflow-wrap:anywhere] pointer-fine:py-2"
      >
        {[...text].map((letter, index) => (
          <span
            key={index}
            className="inline-block origin-bottom whitespace-pre transition-[scale,translate] duration-150 ease-out motion-reduce:transition-none"
          >
            {letter}
          </span>
        ))}
      </span>
    </>
  );
}
