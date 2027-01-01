import { animate, type MotionValue, type PanInfo, useTransform } from 'motion/react';
import { type RefObject, useRef, useState } from 'react';

import { useTouchGrip } from '@/components/machine/use-touch-grip';

/** In em of the scene, counted from where the claw holds the paper. */
const SLOT = 2;
const GRABBED = 6.5;
const REACH = 7;
/** How far the paper has to go to be inside the machine. */
export const PAPER_FALL = 15.6;

const RETURN = { type: 'spring', stiffness: 320, damping: 22 } as const;

export type Pull = {
  rotate: MotionValue<number>;
  isHeld: boolean;
  /** Low enough that letting go feeds the machine. */
  isNear: boolean;
  handlers: {
    onPanStart: (event: PointerEvent) => void;
    onPan: (event: PointerEvent, info: PanInfo) => void;
    onPanEnd: (event: PointerEvent, info: PanInfo) => void;
  };
};

type PullOptions = {
  /** One em of this element is the unit of everything here. */
  scene: RefObject<HTMLElement | null>;
  paper: RefObject<HTMLElement | null>;
  /** Where the paper is, in pixels from the claw. Moved here, and by whoever feeds the machine. */
  x: MotionValue<number>;
  y: MotionValue<number>;
  isOff: boolean;
  /** The page around it scrolls, so not every finger on the paper is for the paper. */
  isOnPage: boolean;
  isStill: boolean;
  /** Called once with how far down the paper already is, from 0 to 1. */
  onFeed: (progress: number) => void;
};

/**
 * Pulls the paper out of the claw by hand. Over the slot it is drawn to the middle, so it goes in
 * straight, and let go too early it swings back up.
 */
export function usePull({ scene, paper, x, y, isOff, isOnPage, isStill, onFeed }: PullOptions): Pull {
  const rotate = useTransform(x, (value) => value / 18);
  const [isHeld, setIsHeld] = useState(false);
  /** The same, readable at once: several moves can arrive before React draws again. */
  const held = useRef(false);
  const [isNear, setIsNear] = useState(false);

  const em = () => (scene.current ? parseFloat(getComputedStyle(scene.current).fontSize) : 16);

  function hold(next: boolean) {
    held.current = next;
    setIsHeld(next);
  }

  function feed() {
    hold(false);
    onFeed(Math.min(1, Math.max(0, y.get() / (PAPER_FALL * em()))));
  }

  function swingBack() {
    hold(false);
    setIsNear(false);
    const back = isStill ? { duration: 0 } : RETURN;
    animate(x, 0, back);
    animate(y, 0, back);
  }

  useTouchGrip({
    element: paper,
    isOn: isOnPage && !isOff,
    onGrip: () => hold(true),
    // Held and let go without a pull. After a pull `onPanEnd` was here first.
    onLoose: () => {
      if (held.current) swingBack();
    },
  });

  return {
    rotate,
    isHeld,
    isNear,
    handlers: {
      onPanStart: ({ pointerType }) => {
        if (!isOff && !(isOnPage && pointerType === 'touch')) hold(true);
      },
      onPan: (_event, { offset }) => {
        if (isOff || !held.current) return;
        const unit = em();
        const down = offset.y / unit;
        const depth = Math.min(1, Math.max(0, down / SLOT));
        const side = Math.max(-REACH, Math.min(REACH, offset.x / unit));
        y.set((down < 0 ? down / 4 : down) * unit);
        x.set(side * (1 - depth * 0.85) * unit);
        setIsNear(down > SLOT);
        // Deep enough: the machine takes it out of the hand.
        if (down > GRABBED) feed();
      },
      onPanEnd: (_event, { offset, velocity }) => {
        if (isOff || !held.current) return;
        const unit = em();
        if (offset.y / unit > SLOT || (offset.y > 0 && velocity.y / unit > 45)) return feed();
        swingBack();
      },
    },
  };
}
