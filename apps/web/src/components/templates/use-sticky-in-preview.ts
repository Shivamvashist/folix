'use client';

import { type MotionValue, useMotionValueEvent } from 'motion/react';
import { type RefObject, useEffect, useRef } from 'react';

type Stuck = {
  element: HTMLElement;
  /** Where it starts, how far below the top it sticks, and how far it can go. In page pixels. */
  start: number;
  top: number;
  room: number;
};

/**
 * A preview is moved by a transform, not by scrolling, so nothing in it sticks. This moves the
 * page's sticky parts along by hand, the way they would follow a real scroll: a column that
 * stays in view on the page stays in view in its preview.
 */
export function useStickyInPreview(
  pageRef: RefObject<HTMLElement | null>,
  y: MotionValue<number>,
  scale: MotionValue<number>,
) {
  const stuckRef = useRef<Stuck[] | null>(null);

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    // Measured again after anything changes size, the next time the page moves.
    const observer = new ResizeObserver(() => {
      stuckRef.current = null;
    });
    observer.observe(page);
    return () => observer.disconnect();
  }, [pageRef]);

  useMotionValueEvent(y, 'change', (moved) => {
    const page = pageRef.current;
    if (!page) return;
    stuckRef.current ??= measure(page, scale.get());
    follow(stuckRef.current, -moved / scale.get());
  });
}

function follow(parts: readonly Stuck[], scrolled: number) {
  for (const { element, start, top, room } of parts) {
    const shift = Math.max(0, Math.min(room, scrolled + top - start));
    element.style.translate = shift > 0 ? `0 ${shift}px` : '';
  }
}

function measure(page: HTMLElement, scale: number): Stuck[] {
  const from = page.getBoundingClientRect().top;
  return [...page.querySelectorAll<HTMLElement>('[class*="sticky"]')].flatMap((element) => {
    const style = getComputedStyle(element);
    const parent = element.parentElement;
    // Parts that only stick sideways, such as the first column of a wide table, stay put.
    if (style.position !== 'sticky' || style.top === 'auto' || !parent) return [];
    element.style.translate = '';
    const [box, around] = [element.getBoundingClientRect(), parent.getBoundingClientRect()];
    return [
      {
        element,
        start: (box.top - from) / scale,
        top: parseFloat(style.top),
        room: Math.max(0, (around.bottom - box.bottom) / scale),
      },
    ];
  });
}
