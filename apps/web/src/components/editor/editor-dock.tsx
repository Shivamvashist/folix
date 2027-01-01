'use client';

import type { ReactNode } from 'react';

import type { Dock } from '@/hooks/use-dock';
import type { DockSnap } from '@/lib/dock-snap';
import { cn } from '@/lib/utils';

/** How much of the drawer shows at each stop. Must match the numbers in `useDock`. */
const SHOWN: Record<DockSnap, string> = {
  closed: '[--shown:calc(5.5rem+env(safe-area-inset-bottom))]',
  half: '[--shown:58dvh]',
  full: '[--shown:100%]',
};

type EditorDockProps = {
  dock: Dock;
  /** False while the page is only looked at: a drawer is then away altogether. */
  isEditing: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * Where the settings live. On wide screens a panel beside the page, as tall as the window. Below that a
 * drawer over the bottom of the page, which only ever moves with `translate`.
 */
export function EditorDock({ dock, isEditing, className, children }: EditorDockProps) {
  return (
    <div
      data-dock=""
      {...dock.handlers}
      className={cn(
        'max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:mx-auto max-lg:h-[calc(100dvh-4.5rem)] max-lg:max-w-2xl max-lg:rounded-t-[1.75rem] max-lg:border max-lg:border-b-0 max-lg:border-border max-lg:bg-background max-lg:shadow-lift',
        // Beside the strip of icons, not under it.
        'md:max-lg:left-18',
        'motion-reduce:transition-none max-lg:translate-y-[calc(100%-var(--shown))] max-lg:transition-[translate] max-lg:duration-500 max-lg:ease-out-expo max-lg:data-dragging:transition-none',
        // The side margin gives focus rings room: a scrolling box cuts off what sticks out.
        'lg:sticky lg:top-4 lg:-mx-1.5 lg:h-[calc(100svh-2rem)]',
        isEditing ? SHOWN[dock.snap] : '[--shown:-1.5rem]',
        className,
      )}
    >
      {children}
    </div>
  );
}
