'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

type FloatingActionBarProps = {
  /** Names the status, so the main action can point to it with `aria-describedby`. */
  statusId: string;
  /** Where things stand, in a few words. */
  status: ReactNode;
  /** Replaces the status when something went wrong. */
  errorMessage: string | null;
  /** The way back, on the left. */
  back: ReactNode;
  /** The one key action, on the right. */
  action: ReactNode;
};

/** Matches `bottom-4`: the gap the bar keeps from the bottom of the screen while it floats. */
const FLOAT_GAP = '0px 0px -16px 0px';

/**
 * Back and forward, always in reach on a long intake screen. The bar floats at the bottom of the
 * screen while there is more below, and settles into the page once the end is reached. Must be
 * the last thing in its parent, because it floats only within the parent's height.
 */
export function FloatingActionBar({ statusId, status, errorMessage, back, action }: FloatingActionBarProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const [isFloating, setIsFloating] = useState(true);

  useEffect(() => {
    const end = endRef.current;
    if (!end) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setIsFloating(!entry.isIntersecting);
      },
      { rootMargin: FLOAT_GAP },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        data-floating={isFloating}
        className={cn(
          'sticky bottom-4 z-20 mt-8 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 rounded-3xl border p-2 transition-[background-color,border-color,box-shadow] duration-300 sm:grid-cols-[1fr_auto_1fr] sm:rounded-full',
          isFloating
            ? 'border-border bg-background/90 shadow-lift backdrop-blur-md'
            : 'border-transparent bg-transparent',
        )}
      >
        <div
          id={statusId}
          className="col-span-2 min-w-0 px-2 pt-1 text-center text-sm sm:order-2 sm:col-span-1 sm:pt-0"
        >
          {errorMessage ? (
            <p role="alert" className="text-destructive">
              {errorMessage}
            </p>
          ) : (
            <p aria-live="polite" className="text-muted-foreground">
              {status}
            </p>
          )}
        </div>
        <div className="flex justify-self-start sm:order-1">{back}</div>
        <div className="flex justify-self-end sm:order-3">{action}</div>
      </div>
      <div ref={endRef} aria-hidden="true" className="h-px" />
    </>
  );
}

/** The size of the way back: compact on a phone, tall on wider screens. The action is a `KeyButton`. */
export const BAR_BACK_CLASS = 'max-sm:px-3 sm:h-12';
/** The size of the key on the right, and of its face. */
export const BAR_KEY = { className: 'h-11 sm:h-12', faceClassName: 'max-sm:px-4 max-sm:text-sm' } as const;
