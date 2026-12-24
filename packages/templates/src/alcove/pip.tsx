'use client';

import { AnimatePresence, motion, useAnimate, useReducedMotion, useSpring } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { FOCUS, RAISED } from './style';

/** Pip nods off when nothing has moved for this long. */
const SLEEP_AFTER_MS = 14_000;
const BLINK_EVERY_MS = 4_200;
const BLINK_MS = 130;
const SAY_MS = 1_600;
/** How far the eyes can turn, in pixels. */
const GAZE = 5;

const HELLOS = ['hi', 'oh, hello', 'that tickles', 'boop', 'nice light today'];

type PipProps = {
  className?: string;
  /** Hops each time this number changes: how the page shares good news. */
  cheer?: number;
  /** No watching, blinking or talking, for the editor. */
  isStill?: boolean;
};

/**
 * A pebble with two eyes that lives on the page. It watches the pointer, blinks, dozes when
 * nobody is around and hops when poked. With reduced motion it only sits there, awake.
 */
export function Pip({ className = '', cheer = 0, isStill = false }: PipProps) {
  const shouldReduceMotion = useReducedMotion();
  const isLively = !isStill && !shouldReduceMotion;
  const [body, animate] = useAnimate<HTMLSpanElement>();
  const lastCheer = useRef(cheer);
  const [isAsleep, setIsAsleep] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [said, setSaid] = useState(0);
  const [isTalking, setIsTalking] = useState(false);
  const gazeX = useSpring(0, { stiffness: 160, damping: 18 });
  const gazeY = useSpring(0, { stiffness: 160, damping: 18 });

  useEffect(() => {
    if (!isLively) return;
    let sleep = setTimeout(() => setIsAsleep(true), SLEEP_AFTER_MS);
    function handleMove(event: PointerEvent) {
      const box = body.current?.getBoundingClientRect();
      if (!box) return;
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const far = Math.max(1, Math.hypot(dx, dy));
      const reach = Math.min(1, far / 160) * GAZE;
      gazeX.set((dx / far) * reach);
      gazeY.set((dy / far) * reach);
      setIsAsleep(false);
      clearTimeout(sleep);
      sleep = setTimeout(() => setIsAsleep(true), SLEEP_AFTER_MS);
    }
    let open: ReturnType<typeof setTimeout>;
    const blink = setInterval(() => {
      setIsBlinking(true);
      open = setTimeout(() => setIsBlinking(false), BLINK_MS);
    }, BLINK_EVERY_MS);
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
      clearTimeout(sleep);
      clearTimeout(open);
      clearInterval(blink);
    };
  }, [body, gazeX, gazeY, isLively]);

  useEffect(() => {
    if (lastCheer.current === cheer) return;
    lastCheer.current = cheer;
    if (isLively) void animate(body.current, HOP, HOP_TIMING);
  }, [animate, body, cheer, isLively]);

  useEffect(() => {
    if (!isTalking) return;
    const timer = setTimeout(() => setIsTalking(false), SAY_MS);
    return () => clearTimeout(timer);
  }, [isTalking, said]);

  function handlePoke() {
    setSaid((count) => count + 1);
    setIsTalking(true);
    if (isLively) void animate(body.current, HOP, HOP_TIMING);
  }

  const isShut = isAsleep || isBlinking;
  const face = (
    <span
      ref={body}
      className="relative block h-13 w-16 origin-bottom rounded-[50%_50%_44%_46%/62%_58%_42%_38%] bg-(--t-accent) shadow-[inset_calc(var(--lx,0)*6px)_5px_8px_oklch(1_0_0/0.45),inset_calc(var(--lx,0)*-7px)_-7px_12px_oklch(0.3_0.06_50/0.22),calc(var(--lx,0)*10px)_7px_12px_oklch(0.36_0.05_45/0.28)]"
    >
      <motion.span
        style={{ x: gazeX, y: gazeY }}
        className="absolute top-[36%] left-1/2 -ml-3 flex w-6 justify-between"
      >
        {[0, 1].map((eye) => (
          <span
            key={eye}
            className={`block w-1.5 rounded-full bg-(--t-on-accent) transition-[height,margin] duration-100 ${isShut ? 'mt-1.5 h-0.5' : 'h-2.5'}`}
          />
        ))}
      </motion.span>
    </span>
  );

  if (isStill) {
    return (
      <span aria-hidden="true" className={`block w-fit ${className}`}>
        {face}
      </span>
    );
  }

  return (
    <span className={`block w-fit ${className}`}>
      <button
        type="button"
        onClick={handlePoke}
        aria-label="Poke Pip, the pebble who lives here"
        className={`relative block cursor-pointer rounded-[2rem] ${FOCUS}`}
      >
        {face}
        <AnimatePresence>
          {isTalking ? (
            <motion.span
              key={said}
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
              className={`absolute bottom-full left-1/2 mb-3 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap text-[oklch(0.27_0.025_50)] ${RAISED}`}
            >
              {HELLOS[(said - 1) % HELLOS.length]}
            </motion.span>
          ) : null}
        </AnimatePresence>
        {isAsleep && !isTalking ? (
          <span aria-hidden="true" className="absolute -top-4 right-0 text-xs text-[oklch(0.45_0.025_50)]">
            z<span className="text-[0.6rem]">z</span>
          </span>
        ) : null}
      </button>
    </span>
  );
}

const HOP = {
  y: [0, 3, -26, 0, -5, 0],
  scaleY: [1, 0.8, 1.1, 0.86, 1.03, 1],
  scaleX: [1, 1.12, 0.94, 1.1, 0.99, 1],
};
const HOP_TIMING = { duration: 0.62, times: [0, 0.16, 0.45, 0.7, 0.85, 1] };
