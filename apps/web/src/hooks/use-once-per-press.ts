'use client';

import { useCallback, useRef } from 'react';

/** Longer than the gap in a double click, shorter than anyone answers a question. */
const PRESS_GAP_MS = 350;

/**
 * Tells a new press from the second half of a double click. A step of a flow changes under the
 * pointer, so without this the second click would answer the next question.
 */
export function useOncePerPress(): () => boolean {
  const last = useRef(-Infinity);
  return useCallback(() => {
    const now = performance.now();
    if (now - last.current < PRESS_GAP_MS) return false;
    last.current = now;
    return true;
  }, []);
}
