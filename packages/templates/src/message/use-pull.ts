'use client';

import { animate, type MotionValue } from 'motion/react';
import { type MouseEvent, type PointerEvent, useRef } from 'react';

/** The furthest something can be drawn back, in pixels, and how far is enough to let go. */
export const FURTHEST = 26;
export const ENOUGH = 11;
/** A hand that moves less than this has pressed, not pulled. */
const PRESS = 4;
const LOOSE = { type: 'spring', stiffness: 520, damping: 18 } as const;

type PullOptions = {
  stone: MotionValue<number>;
  band: MotionValue<number>;
  isOff: boolean;
};

type ButtonPointer = PointerEvent<HTMLButtonElement>;

/**
 * Drawing the stone back with a mouse or a finger. Letting go sends the form. Letting go too
 * early is a change of mind and sends nothing. A press without a pull stays an ordinary click.
 */
export function usePull({ stone, band, isOff }: PullOptions) {
  const hold = useRef<{ from: number; hasPulled: boolean } | null>(null);
  /** Letting go is a click too. After a pull that click has nothing left to do. */
  const skipsClick = useRef(false);

  function letGo() {
    void animate(stone, 0, LOOSE);
    void animate(band, 0, LOOSE);
  }

  return {
    onPointerDown(event: ButtonPointer) {
      skipsClick.current = false;
      if (isOff || event.button !== 0) return;
      hold.current = { from: event.clientX, hasPulled: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: ButtonPointer) {
      const held = hold.current;
      if (!held) return;
      const back = Math.max(0, held.from - event.clientX);
      if (Math.abs(held.from - event.clientX) > PRESS) held.hasPulled = true;
      // Like a real band, it gives less and less.
      const pulled = -FURTHEST * (1 - Math.exp(-back / FURTHEST));
      stone.set(pulled);
      band.set(pulled);
    },
    onPointerUp(event: ButtonPointer) {
      const held = hold.current;
      hold.current = null;
      if (!held?.hasPulled) return;
      skipsClick.current = true;
      if (stone.get() <= -ENOUGH) event.currentTarget.form?.requestSubmit();
      else letGo();
    },
    onPointerCancel() {
      if (hold.current) letGo();
      hold.current = null;
    },
    onClick(event: MouseEvent<HTMLButtonElement>) {
      // A click from the keyboard has no detail, and always counts.
      if (skipsClick.current && event.detail !== 0) event.preventDefault();
      skipsClick.current = false;
    },
  };
}
