'use client';

import { type RefObject, useEffect, useState } from 'react';

/**
 * Whether an element is at least `minWidth` pixels wide, kept current as it resizes. Starts as
 * true, so the server render and the first client render agree; layout itself should come from
 * container queries, and this only decides behaviour (keyboard, animation, observers).
 */
export function useIsWide(ref: RefObject<HTMLElement | null>, minWidth: number): boolean {
  const [isWide, setIsWide] = useState(true);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setIsWide(entry.contentRect.width >= minWidth);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, minWidth]);
  return isWide;
}
