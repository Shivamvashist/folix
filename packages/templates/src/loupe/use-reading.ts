'use client';

import { type RefObject, useEffect, useState } from 'react';

/** How far down the window someone reads: 0 at the top, 1 at the bottom. */
const READING_LINE = 0.34;

/**
 * Which block is being read: the last one that starts above the reading line. Over the last
 * screen of a page the line sinks to the bottom, because the end could never reach it otherwise.
 * `ids` are the ids of the blocks in order, each marked with `data-frame`.
 */
export function useReading(rootRef: RefObject<HTMLElement | null>, ids: string, isStill: boolean): number {
  const [reading, setReading] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || isStill) return;
    const order = ids.split(' ');
    const blocks = [...root.querySelectorAll<HTMLElement>('[data-frame]')];
    let request = 0;

    function read() {
      request = 0;
      const view = window.innerHeight;
      const length = Math.max(0, document.documentElement.scrollHeight - view);
      const lastScreen = Math.min(length, view * (1 - READING_LINE));
      const left = length - window.scrollY;
      const sunk = lastScreen > 0 ? Math.min(1, Math.max(0, 1 - left / lastScreen)) : 0;
      const line = view * (READING_LINE + (1 - READING_LINE) * sunk);
      const last = blocks.filter((block) => block.getBoundingClientRect().top <= line).at(-1);
      setReading(Math.max(0, order.indexOf((last ?? blocks[0])?.id ?? '')));
    }
    function schedule() {
      request ||= requestAnimationFrame(read);
    }

    // Scrolling covers a page. The observer covers a preview, which moves without scrolling.
    const observer = new IntersectionObserver(schedule, {
      rootMargin: `0px 0px -${(1 - READING_LINE) * 100}% 0px`,
    });
    for (const block of blocks) observer.observe(block);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ids, isStill, rootRef]);

  return reading;
}
