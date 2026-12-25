'use client';

import { useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

import { useTable } from './light-table';
import { FOCUS, MUTED } from './style';

/**
 * The switch for the lamp under the table: a dark page for whoever prefers one. Where the browser
 * can, the change spreads out from the switch like light would.
 */
export function Lamp() {
  const { isLampOn, switchLamp } = useTable();
  const shouldReduceMotion = useReducedMotion();
  const buttonRef = useRef<HTMLButtonElement>(null);
  /** Told once the page has been drawn with the lamp switched. */
  const drawnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    drawnRef.current?.();
    drawnRef.current = null;
  }, [isLampOn]);

  function handleClick() {
    const button = buttonRef.current;
    if (!button || shouldReduceMotion || typeof document.startViewTransition !== 'function') {
      switchLamp();
      return;
    }
    const box = button.getBoundingClientRect();
    const [x, y] = [box.left + 14, box.top + box.height / 2];
    const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const change = document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          drawnRef.current = resolve;
          switchLamp();
        }),
    );
    void change.ready
      .then(() => {
        const timing = { duration: 520, easing: 'cubic-bezier(0.3, 0, 0.1, 1)', fill: 'both' } as const;
        const root = document.documentElement;
        // Browsers cross-fade the two pictures by default: here the new one covers the old instead.
        const solid = { opacity: [1, 1], mixBlendMode: ['normal', 'normal'] };
        root.animate(solid, { ...timing, pseudoElement: '::view-transition-old(root)' });
        root.animate(
          {
            ...solid,
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`],
          },
          { ...timing, pseudoElement: '::view-transition-new(root)' },
        );
      })
      // Skipped by the browser, for example in a hidden tab: the lamp has switched all the same.
      .catch(() => undefined);
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      role="switch"
      aria-checked={isLampOn}
      onClick={handleClick}
      className={`group/lamp flex shrink-0 items-center gap-2.5 rounded-full py-1.5 text-[0.95rem] ${MUTED} ${FOCUS}`}
    >
      <span
        aria-hidden="true"
        className="relative h-6 w-11 rounded-full border border-(--rule) bg-[color-mix(in_oklab,var(--ink)_7%,transparent)]"
      >
        <span
          className={`absolute top-0.5 left-0.5 size-[1.125rem] rounded-full transition-[translate,background-color,box-shadow] duration-250 ease-[cubic-bezier(0.34,1.4,0.5,1)] group-active/lamp:scale-90 motion-reduce:transition-none ${isLampOn ? 'translate-x-5 bg-(--t-accent) shadow-[0_0_0_1px_oklch(0.25_0.04_262/0.25),0_0_14px_var(--t-accent)]' : 'bg-(--muted)'}`}
        />
      </span>
      Lamp
    </button>
  );
}
