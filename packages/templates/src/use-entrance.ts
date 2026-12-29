'use client';

import { type DOMKeyframesDefinition, type Easing, useAnimate } from 'motion/react';
import { useLayoutEffect, useRef } from 'react';

type Entrance = { keyframes: DOMKeyframesDefinition; duration: number; ease: Easing };

/**
 * Plays an entrance each time a panel comes on screen. The panel itself is never made again, so
 * a message somebody was writing in it is still there when they come back.
 */
export function useEntrance(isShown: boolean, isAnimated: boolean, entrance: Entrance) {
  const [panel, animate] = useAnimate<HTMLDivElement>();
  const wasShown = useRef(isShown);
  const { keyframes, duration, ease } = entrance;

  useLayoutEffect(() => {
    const isEntering = isShown && !wasShown.current;
    wasShown.current = isShown;
    if (!isEntering || !isAnimated) return;
    const element = panel.current;
    const playback = animate(element, keyframes, { duration, ease });
    // A clip or a filter left behind would cut off whatever reaches past the panel.
    const tidy = () => Object.keys(keyframes).forEach((key) => element.style.removeProperty(toCss(key)));
    void playback.then(tidy);
    return () => {
      playback.complete();
      tidy();
    };
  }, [isShown, isAnimated, keyframes, duration, ease, animate, panel]);

  return panel;
}

const toCss = (key: string) =>
  key === 'y' ? 'transform' : key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
