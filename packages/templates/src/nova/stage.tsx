'use client';

import { type PointerEvent, type ReactNode, useRef, useState } from 'react';

import { useSky } from './sky';

type StageProps = { className: string; hasDial: boolean; children: ReactNode };

/** A press that moved less than this is a tap, in pixels. */
const TAP = 5;

/**
 * The opening of the page. Anywhere that is not text the sky can be taken hold of and turned
 * about its pole, back through the years. Resting on a trail names it, a tap leads to it.
 */
export function Stage({ className, hasDial, children }: StageProps) {
  const { look, getView, toSky } = useSky();
  const hold = useRef<{ angle: number; x: number; y: number; moved: boolean } | null>(null);
  const [grip, setGrip] = useState<'open' | 'held' | 'trail'>('open');
  const [hasTurned, setHasTurned] = useState(false);

  /** Where the pointer is around the pole, in degrees. */
  function readAngle(event: PointerEvent): number {
    const pole = getView()?.getPole() ?? { x: 0, y: 0 };
    const { x, y } = toSky(event.clientX, event.clientY);
    return (Math.atan2(y - pole.y, x - pole.x) * 180) / Math.PI;
  }

  function take(event: PointerEvent<HTMLElement>) {
    if (!hasDial || event.button !== 0 || isText(event.target)) return;
    hold.current = { angle: readAngle(event), x: event.clientX, y: event.clientY, moved: false };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const view = getView();
    if (!hasDial || !view) return;
    // Let go somewhere outside the window.
    if (event.buttons === 0) hold.current = null;
    const held = hold.current;
    if (!held) {
      if (event.pointerType !== 'mouse') return;
      const { x, y } = toSky(event.clientX, event.clientY);
      const found = isText(event.target) ? null : view.find(x, y);
      look(found ? [found] : null);
      setGrip(found ? 'trail' : 'open');
      return;
    }
    if (!held.moved && Math.hypot(event.clientX - held.x, event.clientY - held.y) < TAP) return;
    if (!held.moved) {
      held.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      look(null);
      setGrip('held');
      setHasTurned(true);
    }
    const angle = readAngle(event);
    // The short way round, across the seam at 180 degrees.
    view.drag(((angle - held.angle + 540) % 360) - 180);
    held.angle = angle;
  }

  function letGo(event: PointerEvent<HTMLElement>) {
    const held = hold.current;
    hold.current = null;
    if (!held) return;
    if (held.moved) {
      getView()?.release();
      setGrip('open');
      return;
    }
    const { x, y } = toSky(event.clientX, event.clientY);
    const found = event.type === 'pointerup' ? getView()?.find(x, y) : null;
    if (found) window.location.hash = found;
  }

  return (
    <section
      id="about"
      onPointerDown={take}
      onPointerMove={move}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onPointerLeave={() => (hold.current ? undefined : look(null))}
      className={`${className} ${hasDial ? `touch-pan-y ${{ open: 'cursor-grab', held: 'cursor-grabbing select-none', trail: 'cursor-pointer' }[grip]}` : ''}`}
    >
      {children}
      {hasDial ? (
        <p
          aria-hidden="true"
          className={`pointer-events-none absolute right-6 bottom-7 hidden text-sm text-[oklch(0.74_0.014_250)] transition-opacity duration-500 @4xl:right-12 @4xl:block ${hasTurned ? 'opacity-0' : ''}`}
        >
          Drag the sky to go back in time
        </p>
      ) : null}
    </section>
  );
}

/** Text stays selectable and links stay links. */
function isText(target: EventTarget): boolean {
  return target instanceof Element && target.closest('a, button, input, label, [data-words]') !== null;
}
