'use client';

import { animate, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';

import { createLensView } from './lens-view';
import type { PrintWord } from './microprint';

type LensProps = {
  /** What to print the name with. Without any there is nothing to look closer at. */
  words: readonly PrintWord[];
  isStill: boolean;
  className?: string;
  /** The name, as an element marked with `data-name`. */
  children: ReactNode;
};

const FOLLOW = { stiffness: 380, damping: 34, mass: 0.7 } as const;
/** Where the glass lies until somebody takes it: a share of the name's width and height. */
const REST = { x: 0.73, y: 0.5 };
/** How far it wanders by itself, and how long that takes in seconds. */
const WANDER = { x: 0.16, seconds: 11 };

/**
 * The name, and a glass lying on it. To the eye the letters are solid. Through the glass they turn
 * out to be printed from the work further down the page. The glass follows a mouse, is dragged
 * with a finger, and otherwise wanders over the name slowly enough to be noticed.
 */
export function Lens({ words, isStill, className = '', children }: LensProps) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const isCalm = Boolean(useReducedMotion());
  const [size, setSize] = useState(0);
  const [isTaken, setIsTaken] = useState(false);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const x = useSpring(targetX, FOLLOW);
  const y = useSpring(targetY, FOLLOW);
  const isOff = isStill || words.length === 0;

  useEffect(() => {
    const element = stage.current;
    if (!element || isOff) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0;
      setSize(Math.round(Math.min(300, Math.max(132, width * 0.23))));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [isOff]);

  useEffect(() => {
    const [root, surface] = [stage.current, canvas.current];
    const name = root?.querySelector<HTMLElement>('[data-name]');
    if (!root || !surface || !name || size === 0) return;
    const probe = getComputedStyle(root);
    const view = createLensView({
      canvas: surface,
      stage: root,
      name,
      words,
      size,
      colours: {
        paper: probe.getPropertyValue('--paper'),
        ground: probe.getPropertyValue('--t-accent'),
        print: probe.getPropertyValue('--t-on-accent'),
      },
    });
    if (!view) return;

    let frame = 0;
    const redraw = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        view.draw(x.get(), y.get());
      });
    };
    const place = () => {
      view.measure();
      const box = readName(root, name);
      const spot = [box.x + box.width * REST.x, box.y + box.height * REST.y] as const;
      targetX.jump(spot[0]);
      targetY.jump(spot[1]);
      x.jump(spot[0]);
      y.jump(spot[1]);
      redraw();
    };
    place();
    // Until its font has arrived the name is in another one.
    void document.fonts.ready.then(place);
    const stops = [x.on('change', redraw), y.on('change', redraw)];
    return () => {
      cancelAnimationFrame(frame);
      stops.forEach((stop) => stop());
    };
  }, [size, words, targetX, targetY, x, y]);

  // Left alone, it wanders over the name and back.
  useEffect(() => {
    const root = stage.current;
    const name = root?.querySelector<HTMLElement>('[data-name]');
    if (!root || !name || size === 0 || isTaken || isCalm || root.closest('[inert]')) return;
    const box = readName(root, name);
    const middle = box.x + box.width * REST.x;
    const reach = box.width * WANDER.x;
    const playback = [
      animate(targetX, [middle, middle + reach, middle - reach * 2.6, middle], {
        duration: WANDER.seconds,
        ease: 'easeInOut',
        repeat: Infinity,
      }),
      animate(targetY, box.y + box.height * REST.y, { duration: 1 }),
    ];
    const observer = new IntersectionObserver(([entry]) => {
      playback.forEach((each) => (entry?.isIntersecting ? each.play() : each.pause()));
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
      playback.forEach((each) => each.stop());
    };
  }, [size, isTaken, isCalm, targetX, targetY]);

  function follow(event: PointerEvent<HTMLElement>) {
    const box = stage.current?.getBoundingClientRect();
    if (!box) return;
    targetX.set(event.clientX - box.left);
    targetY.set(event.clientY - box.top);
  }

  return (
    <div
      ref={stage}
      onPointerMove={(event) => {
        if (isOff || event.pointerType !== 'mouse') return;
        setIsTaken(true);
        follow(event);
      }}
      onPointerLeave={(event) => (event.pointerType === 'mouse' ? setIsTaken(false) : undefined)}
      className={`relative ${isOff ? '' : 'pointer-fine:cursor-none'} ${className}`}
    >
      {children}
      {size > 0 && !isOff ? (
        <motion.div
          aria-hidden="true"
          style={{ x, y, width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            setIsTaken(true);
          }}
          onPointerMove={(event) => {
            if (event.pointerType !== 'mouse' && isTaken) follow(event);
          }}
          onPointerUp={(event) => (event.pointerType === 'mouse' ? undefined : setIsTaken(false))}
          onPointerCancel={() => setIsTaken(false)}
          className="absolute top-0 left-0 touch-none rounded-full shadow-[0_2px_6px_oklch(0.25_0.04_262/0.3),0_30px_50px_-18px_oklch(0.25_0.04_262/0.5)]"
        >
          <canvas ref={canvas} className="block size-full rounded-full" />
          {/* The rim, and the light on the glass. */}
          <span className="absolute inset-0 rounded-full border-[3px] border-(--ink) shadow-[inset_0_0_0_1.5px_oklch(1_0_0/0.85),inset_0_10px_24px_oklch(0.25_0.04_262/0.22),inset_0_-8px_18px_oklch(1_0_0/0.5)]" />
          <span className="absolute inset-[5%] rounded-full bg-[radial-gradient(ellipse_52%_30%_at_32%_12%,oklch(1_0_0/0.7),transparent_70%)]" />
        </motion.div>
      ) : null}
    </div>
  );
}

/** Where the letters stand, seen from the stage. The heading itself is as wide as the page. */
function readName(stage: HTMLElement, name: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(name);
  const [from, box] = [stage.getBoundingClientRect(), range.getBoundingClientRect()];
  return { x: box.left - from.left, y: box.top - from.top, width: box.width, height: box.height };
}
