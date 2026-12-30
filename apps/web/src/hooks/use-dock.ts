'use client';

import { type FocusEvent, type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';

import { useMediaQuery } from '@/hooks/use-media-query';
import { type DockSnap, pickDockSnap } from '@/lib/dock-snap';

/** Below this the settings are a drawer. The same width as Tailwind's `lg`. */
const IS_DRAWER = '(width < 64rem)';
/** Less than this is a tap. */
const DRAG_PX = 6;
/** Must match the heights in `EditorDock`. */
const TABS_REM = 5.5;
const HALF = 0.58;

const TEXT_FIELD =
  'textarea, input:not([type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="button"])';

type Drag = {
  startY: number;
  startShown: number;
  lastY: number;
  lastAt: number;
  speed: number;
  isOn: boolean;
};

/** The drawer that is held by this part of it. */
const findDock = (event: PointerEvent<HTMLElement>) =>
  event.currentTarget.closest<HTMLElement>('[data-dock]');

/**
 * The settings of the editor as a drawer that comes up from the bottom of a phone. While a finger is on it,
 * it is moved directly and nothing renders. On wide screens it is a panel that stands still, and all of
 * this does nothing.
 */
export function useDock() {
  const drag = useRef<Drag | null>(null);
  const [snap, setSnap] = useState<DockSnap>('closed');
  const isDrawer = useMediaQuery(IS_DRAWER);

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    const dock = findDock(event);
    if (!dock || !isDrawer || !event.isPrimary || event.button !== 0) return;
    const startShown = window.innerHeight - dock.getBoundingClientRect().top;
    drag.current = {
      startY: event.clientY,
      startShown,
      lastY: event.clientY,
      lastAt: event.timeStamp,
      speed: 0,
      isOn: false,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const [dock, now] = [findDock(event), drag.current];
    if (!dock || !now) return;
    const moved = now.startY - event.clientY;
    if (!now.isOn) {
      if (Math.abs(moved) < DRAG_PX) return;
      now.isOn = true;
      // A mouse can leave the drawer, and must not press the tab it started on. A touch stays with what it
      // started on by itself.
      if (event.pointerType === 'mouse') event.currentTarget.setPointerCapture(event.pointerId);
      dock.dataset.dragging = '';
    }
    const elapsed = event.timeStamp - now.lastAt;
    if (elapsed > 0) now.speed = now.speed * 0.6 + ((now.lastY - event.clientY) / elapsed) * 0.4;
    [now.lastY, now.lastAt] = [event.clientY, event.timeStamp];
    const shown = Math.min(dock.offsetHeight, now.startShown + moved);
    dock.style.translate = `0 ${dock.offsetHeight - shown}px`;
  }

  function handlePointerEnd(event: PointerEvent<HTMLElement>) {
    const [dock, now] = [findDock(event), drag.current];
    drag.current = null;
    if (!dock || !now?.isOn) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const next = pickDockSnap({
      shown: now.startShown + now.startY - event.clientY,
      // Held still before it was let go: no flick.
      speed: event.timeStamp - now.lastAt > 80 ? 0 : now.speed,
      stops: { closed: TABS_REM * rem, half: window.innerHeight * HALF, full: dock.offsetHeight },
    });
    delete dock.dataset.dragging;
    dock.style.translate = '';
    setSnap(next);
  }

  return {
    snap,
    setSnap,
    /** Only the tabs can be reached: the rest is below the edge of the screen. */
    isShut: isDrawer && snap === 'closed',
    /** Opens it halfway if only the tabs were showing. */
    open: () => setSnap((current) => (current === 'closed' ? 'half' : current)),
    toggle: () => setSnap((current) => (current === 'closed' ? 'half' : 'closed')),
    /** For the part it is held by. */
    grip: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
    },
    /** For the whole drawer. */
    handlers: {
      // The keyboard of a phone takes half the screen, so a field gets all there is.
      onFocus: (event: FocusEvent<HTMLElement>) => {
        if (isDrawer && event.target.matches(TEXT_FIELD)) setSnap('full');
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (isDrawer && event.key === 'Escape' && !event.defaultPrevented) setSnap('closed');
      },
    },
  };
}

export type Dock = ReturnType<typeof useDock>;
