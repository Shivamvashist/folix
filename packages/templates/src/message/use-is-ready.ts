'use client';

import { useSyncExternalStore } from 'react';

/** Nothing to listen to: it changes once, when React takes over. */
const noop = () => undefined;
const never = () => noop;

/** False in the server's HTML and until the page has started, then true. */
export function useIsReady(): boolean {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}
