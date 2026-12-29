'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** Someone who asked their device for less movement. */
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/**
 * Whether a media query matches. False on the server and while the page hydrates, so markup that
 * depends on it never differs from what the server sent: use this, and not `useReducedMotion`
 * from Motion, wherever the answer decides what is rendered.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => false,
  );
}
