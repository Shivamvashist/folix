'use client';

import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { TextTag } from '../types';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#+*';
const DURATION_MS = 620;

type ScrambleTextProps = {
  text: string;
  as?: TextTag;
  className?: string;
};

/**
 * A title that resolves out of random characters, left to right, when it appears. The real
 * text is rendered first (for search engines, no-JS and screen readers, which always get
 * `aria-label`), so nothing depends on the effect. It also keeps its place under the random
 * letters: they are wider, and would push the page about by wrapping onto one more line.
 * Skipped for reduced motion and while hidden.
 */
export function ScrambleText({ text, as: Tag = 'span', className }: ScrambleTextProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [scrambled, setScrambled] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (prefersReducedMotion || !element || element.offsetParent === null || text.trim() === '') {
      setScrambled(null);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / DURATION_MS);
      if (progress === 1) {
        setScrambled(null);
        return;
      }
      const settled = Math.floor(progress * text.length);
      setScrambled(
        Array.from(text, (character, index) =>
          index < settled || character === ' '
            ? character
            : (GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? character),
        ).join(''),
      );
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text, prefersReducedMotion]);

  if (text.trim() === '') return null;
  return (
    <Tag
      ref={(element: HTMLElement | null) => {
        ref.current = element;
      }}
      aria-label={text}
      className={className}
    >
      <span aria-hidden="true" className="relative block">
        <span className={scrambled === null ? '' : 'invisible'}>{text}</span>
        {scrambled === null ? null : (
          <span className="absolute inset-0 overflow-clip [overflow-clip-margin:0.15em]">{scrambled}</span>
        )}
      </span>
    </Tag>
  );
}
