'use client';

import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

/** Long enough to leave alone what the pointer only passes on its way. */
const ENTER_MS = 140;
/** Long enough for what is shown to go back to rest first. */
const LEAVE_MS = 900;

/**
 * Whether a mouse is resting on something. A touch does not count: there, the same movement scrolls.
 * Spread `handlers` on the element.
 */
export function useLinger() {
  const [isOn, setIsOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const change = useCallback((next: boolean, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setIsOn(next), ms);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const handlers = useMemo(
    () => ({
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType === 'mouse') change(true, ENTER_MS);
      },
      onPointerLeave: () => change(false, LEAVE_MS),
    }),
    [change],
  );
  return { isOn, handlers };
}
