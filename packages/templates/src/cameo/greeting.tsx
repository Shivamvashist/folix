'use client';

import { useReducedMotion } from 'motion/react';
import { Fragment, useEffect, useRef } from 'react';

import { useCast } from './cast';
import { type Greeting as Fitted, getAdvance, getGrowth, NARROWEST, WIDEST } from './greeting-data';

/** How much wider a letter gets right under the pointer, in percent of the font's width. */
const GIVE = 62;
/** How far around the pointer letters notice it, in ems. */
const REACH = 0.62;
const WAVE_MS = 900;

type GreetingProps = {
  greeting: Fitted;
  className: string;
};

/**
 * The greeting, letter by letter. Letters near the pointer grow wide and the others make room,
 * so the line keeps its length. Poking the character sends a wave through it.
 */
export function Greeting({ greeting, className }: GreetingProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const { onPoke } = useCast();
  const { lines } = greeting;
  const isElastic = !shouldReduceMotion && lines.every((line) => line.stretch !== null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !isElastic) return;
    const rows = [...root.querySelectorAll<HTMLElement>('[data-row]')].map((row, index) => {
      const rest = lines[index]?.stretch ?? 100;
      let along = 0;
      const letters = [...row.querySelectorAll<HTMLElement>('[data-letter]')].map((element) => {
        const text = element.dataset.letter ?? '';
        const advance = getAdvance(text, rest);
        along += advance;
        return { element, middle: along - advance / 2, growth: getGrowth(text), at: rest };
      });
      return { row, rest, letters, length: along };
    });
    let pointer: { x: number; y: number } | null = null;
    let wave: { x: number; from: number } | null = null;
    let frame = 0;

    function draw(now: number) {
      frame = 0;
      let isMoving = false;
      for (const { row, rest, letters, length } of rows) {
        const box = row.getBoundingClientRect();
        const em = box.height;
        const left = box.left + box.width / 2 - (length * em) / 2;
        const isNear =
          pointer !== null && pointer.y > box.top - em * 0.1 && pointer.y < box.bottom + em * 0.1;
        const age = wave ? (now - wave.from) / WAVE_MS : 1;
        const wants = letters.map(({ middle }) => {
          const x = left + middle * em;
          const near = isNear && pointer ? Math.exp(-(((x - pointer.x) / em / REACH) ** 2)) : 0;
          const far = wave ? Math.abs(x - wave.x) / em : 0;
          const passing = wave && age < 1 ? Math.exp(-(((far - age * 5) / 0.7) ** 2)) * (1 - age) : 0;
          return GIVE * near + GIVE * 0.8 * passing;
        });
        // What some gain the whole line gives, in proportion to how much each letter grows.
        const growth = letters.reduce((sum, letter) => sum + letter.growth, 0);
        const gained = letters.reduce((sum, letter, index) => sum + letter.growth * (wants[index] ?? 0), 0);
        const given = growth > 0 ? gained / growth : 0;
        letters.forEach((letter, index) => {
          const to = Math.min(WIDEST, Math.max(NARROWEST, rest + (wants[index] ?? 0) - given));
          letter.at += (to - letter.at) * 0.16;
          if (Math.abs(to - letter.at) > 0.15) isMoving = true;
          else letter.at = to;
          letter.element.style.fontStretch = `${letter.at.toFixed(1)}%`;
        });
      }
      if (wave && now - wave.from > WAVE_MS) wave = null;
      if (isMoving || wave) wake();
    }
    function wake() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function handleMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      pointer = { x: event.clientX, y: event.clientY };
      wake();
    }
    function handleLeave() {
      pointer = null;
      wake();
    }
    const area = root.closest<HTMLElement>('[data-stage]') ?? root;
    area.addEventListener('pointermove', handleMove, { passive: true });
    area.addEventListener('pointerleave', handleLeave);
    const stopPoking = onPoke((x) => {
      wave = { x, from: performance.now() };
      wake();
    });
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener('pointermove', handleMove);
      area.removeEventListener('pointerleave', handleLeave);
      stopPoking();
    };
  }, [isElastic, lines, onPoke]);

  return (
    <span ref={ref} aria-hidden="true" className={className}>
      {lines.map((line, row) => (
        <Fragment key={row}>
          <span
            data-row=""
            style={line.stretch === null ? undefined : { fontStretch: `${line.stretch}%` }}
            className="block h-[1em] whitespace-pre"
          >
            {[...line.text].map((letter, index) => (
              <span key={index} data-letter={letter}>
                {letter}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
