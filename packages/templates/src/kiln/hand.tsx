'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';

import { HAND_FRAMES, HAND_HOLD, HAND_STRIP, Puppet } from './puppet';

/** A hand for a stage. It is there once its pictures are, and until then the pointer stays what it is. */
export function useHand(isWanted: boolean): {
  handRef: RefObject<HTMLSpanElement | null>;
  puppet: RefObject<Puppet | null>;
  isReady: boolean;
} {
  const handRef = useRef<HTMLSpanElement>(null);
  const puppet = useRef<Puppet | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const hand = handRef.current;
    if (!isWanted || !hand) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const made = new Puppet(hand, () => calm.matches);
    const strip = new Image();
    strip.src = HAND_STRIP;
    let isGone = false;
    strip
      .decode()
      .then(() => {
        if (isGone) return;
        puppet.current = made;
        setIsReady(true);
      })
      .catch(() => undefined);
    return () => {
      isGone = true;
      made.stop();
      puppet.current = null;
    };
  }, [isWanted]);

  return { handRef, puppet, isReady };
}

/** The small hand of the potter. It lies over a stage and never takes a press away from it. */
export function Hand({ ref, className }: { ref: RefObject<HTMLSpanElement | null>; className: string }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-clip">
      <span
        ref={ref}
        style={{
          backgroundImage: `url(${HAND_STRIP})`,
          backgroundSize: `${HAND_FRAMES * 100}% 100%`,
          transformOrigin: `${HAND_HOLD.x * 100}% ${HAND_HOLD.y * 100}%`,
        }}
        className={`absolute top-0 left-0 block aspect-square opacity-0 drop-shadow-[0_6px_7px_rgb(40_22_12/0.38)] will-change-transform ${className}`}
      />
    </span>
  );
}
