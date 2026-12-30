'use client';

import type { Theme } from '@folix/schema';
import { type PointerEvent, type ReactNode, useRef, useState } from 'react';

import { PAPERS } from './palette';
import { Ribbons, type RibbonStop } from './ribbons';
import type { Spread } from './spreads';
import { FOCUS, getUnfoldStyle, TABLE } from './style';
import { useBook } from './use-book';

type RoomProps = {
  name: string;
  theme: Theme;
  spreads: readonly Spread[];
  stops: readonly RibbonStop[];
  /** The editor: the book is open and lies still. */
  isStill: boolean;
  /** The text of the page, with a `data-spread` for each spread, in the same order. */
  children: ReactNode;
};

/** Moved further than this, in pixels, a press is a drag and no longer a tap. */
const TAP = 6;

/** The table with the book on it, and the text beside it that turns its pages. */
export function Room({ name, theme, spreads, stops, isStill, children }: RoomProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const press = useRef<{ x: number; y: number; isDrag: boolean } | null>(null);
  const [isNight, setIsNight] = useState(false);
  const [open, setOpen] = useState(0);
  const [isTouched, setIsTouched] = useState(false);
  const { isDrawn, readerRef } = useBook({
    rootRef,
    canvasRef,
    name,
    spreads,
    papers: PAPERS[theme.accent],
    isNight,
    isStill,
    onRead: setOpen,
  });

  function toPoint(event: PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * 2 - 1,
      y: 1 - ((event.clientY - box.top) / box.height) * 2,
    };
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const reader = readerRef.current;
    if (!reader) return;
    const start = press.current;
    if (start) {
      const by = event.clientX - start.x;
      if (Math.abs(by) > TAP) start.isDrag = true;
      if (start.isDrag) reader.look((-by / event.currentTarget.clientWidth) * 1.9, true);
    } else if (event.pointerType === 'mouse') {
      const { x, y } = toPoint(event);
      reader.look(x * 0.13);
      reader.brush(x, y);
    }
  }

  function release(event: PointerEvent<HTMLCanvasElement>) {
    const start = press.current;
    press.current = null;
    const reader = readerRef.current;
    if (!start || !reader) return;
    const { x, y } = toPoint(event);
    if (!start.isDrag && event.type === 'pointerup') reader.poke(x, y);
    reader.look(0);
    setIsTouched(true);
  }

  return (
    <div
      ref={rootRef}
      style={getUnfoldStyle(theme)}
      data-night={isNight || undefined}
      className={`relative min-h-full overflow-x-clip font-sans wrap-break-word antialiased selection:bg-(--pop) selection:text-(--ink) @4xl:grid @4xl:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] ${TABLE}`}
    >
      <div
        data-stage=""
        className="sticky top-[var(--page-top,0px)] z-10 h-[min(46svh,78cqi)] min-h-64 bg-(--table) transition-colors duration-500 motion-reduce:transition-none @4xl:order-2 @4xl:h-[calc(100svh-var(--page-top,0px))] @4xl:min-h-0"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          onPointerDown={(event) => {
            press.current = { x: event.clientX, y: event.clientY, isDrag: false };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={() => {
            if (!press.current) readerRef.current?.look(0);
          }}
          className={`absolute inset-0 size-full cursor-grab touch-pan-y font-unfold transition-opacity duration-500 active:cursor-grabbing motion-reduce:transition-none ${isDrawn ? '' : 'opacity-0'}`}
        />
        <Ribbons stops={stops} open={spreads[open]?.id ?? ''} />
        {isStill ? null : <Lamp isNight={isNight} onPull={() => setIsNight(!isNight)} />}
        {isStill ? null : (
          <p
            className={`pointer-events-none absolute inset-x-0 bottom-3 text-center text-sm transition-opacity duration-500 @4xl:bottom-6 ${isDrawn && !isTouched && open === 0 ? 'opacity-85' : 'opacity-0'}`}
          >
            Tap the paper. Drag to look around.
          </p>
        )}
        {/* On a phone the text goes under the table's edge. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[calc(100%-1px)] h-8 bg-linear-to-b from-(--table) to-transparent @4xl:hidden"
        />
      </div>
      <main className="px-6 pb-24 @3xl:px-10 @4xl:order-1 @4xl:pr-4 @4xl:pb-0 @6xl:pl-16">{children}</main>
    </div>
  );
}

/** The cord of the lamp over the table. A pull turns it off, and the windows in the book light up. */
function Lamp({ isNight, onPull }: { isNight: boolean; onPull: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={isNight}
      onClick={onPull}
      aria-label="Turn the lamp off"
      title={isNight ? 'Turn the lamp on' : 'Turn the lamp off'}
      className={`group absolute top-0 right-4 flex h-24 w-11 justify-center rounded-b-full @4xl:right-8 @4xl:h-36 ${FOCUS} focus-visible:-outline-offset-2`}
    >
      <span
        aria-hidden="true"
        className="flex h-full origin-top -translate-y-3 flex-col items-center transition-transform duration-300 ease-[cubic-bezier(0.3,1.9,0.5,1)] group-hover:-translate-y-2 group-active:translate-y-1 group-active:duration-75 motion-reduce:transition-none"
      >
        <span className="w-0.5 flex-1 bg-current opacity-60" />
        <span className="h-6 w-4 rounded-[0.35rem_0.35rem_0.6rem_0.6rem] bg-(--pop) shadow-[0_2px_3px_rgb(0_0_0/0.25)]" />
      </span>
    </button>
  );
}
