'use client';

import { useReducedMotion } from 'motion/react';
import {
  createContext,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from 'react';

import { type Crumb, createShoal, drawKoi, type Point, swim } from './koi';

type Ring = Point & { age: number; reach: number };
type Feed = (at?: Point) => void;

const FeedContext = createContext<Feed | null>(null);

const MAX_CRUMBS = 14;
const RING_SECONDS = 1.9;
const CRUMB_SECONDS = 14;
/** The pointer has to rest this long before the fish get curious. */
const REST_MS = 450;
/** Things that do something of their own when pressed: pressing them does not feed the fish. */
const BUSY = 'a, button, input, textarea, [role="tab"], [contenteditable]';

type WaterProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** The colour of the koi's patches, as a CSS colour. */
  accent: string;
  /** One still picture of the pond, for the editor. */
  isStill?: boolean;
};

/**
 * The pond. Koi swim on a canvas behind the page, each with a shadow on the floor far below.
 * Tapping open water drops a crumb and a ring; the fish race for it. They come to look at a
 * pointer that rests. The canvas follows the screen, stops when it cannot be seen, and with
 * reduced motion shows one still picture.
 */
export function Water({ children, className, style, accent, isStill = false }: WaterProps) {
  const shouldReduceMotion = useReducedMotion();
  const isCalm = isStill || Boolean(shouldReduceMotion);
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const feedRef = useRef<Feed>(() => undefined);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!root || !canvas || !context) return;

    let [width, height] = [0, 0];
    let shoal = createShoal(1, 1);
    let crumbs: Crumb[] = [];
    let rings: Ring[] = [];
    let guest: Point | null = null;
    let guestAt = 0;
    let frame = 0;
    let last = 0;
    let isSeen = false;

    function draw() {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      for (const koi of shoal) drawKoi(context, koi, accent);
      context.fillStyle = 'oklch(0.55 0.09 65)';
      for (const crumb of crumbs) {
        context.beginPath();
        context.arc(crumb.x, crumb.y, 2.6, 0, Math.PI * 2);
        context.fill();
      }
      context.lineWidth = 1.5;
      for (const ring of rings) {
        const life = ring.age / RING_SECONDS;
        for (const lag of [0, 0.22]) {
          const at = life - lag;
          if (at <= 0) continue;
          context.strokeStyle = `oklch(1 0 0 / ${(0.85 * (1 - life)).toFixed(3)})`;
          context.beginPath();
          context.arc(ring.x, ring.y, ring.reach * (1 - (1 - at) ** 2), 0, Math.PI * 2);
          context.stroke();
        }
      }
    }

    function tick(now: number) {
      // A long gap (a hidden tab) must not fling the fish across the pond.
      const seconds = Math.min(0.05, (now - last) / 1000);
      last = now;
      const isResting = guest !== null && now - guestAt > REST_MS;
      for (const koi of shoal) {
        const eaten = swim(koi, { width, height, crumbs, guest: isResting ? guest : null }, seconds);
        if (!eaten) continue;
        crumbs = crumbs.filter((crumb) => crumb !== eaten);
        rings.push({ x: eaten.x, y: eaten.y, age: 0, reach: 26 });
      }
      for (const thing of [...rings, ...crumbs]) thing.age += seconds;
      rings = rings.filter((ring) => ring.age < RING_SECONDS);
      crumbs = crumbs.filter((crumb) => crumb.age < CRUMB_SECONDS);
      draw();
      frame = requestAnimationFrame(tick);
    }

    function run() {
      cancelAnimationFrame(frame);
      if (isCalm || !isSeen || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    const resize = new ResizeObserver(() => {
      const isFirst = width === 0;
      const isNarrower = canvas.clientWidth !== width;
      [width, height] = [canvas.clientWidth, canvas.clientHeight];
      const density = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      context.setTransform(density, 0, 0, density, 0, 0);
      if (isFirst || (isCalm && isNarrower)) shoal = createShoal(width, height);
      draw();
    });
    const sight = new IntersectionObserver(([entry]) => {
      isSeen = entry?.isIntersecting ?? false;
      run();
    });
    resize.observe(canvas);
    sight.observe(canvas);
    document.addEventListener('visibilitychange', run);

    function handleMove(event: globalThis.PointerEvent) {
      if (event.pointerType !== 'mouse' || !canvas) return;
      const box = canvas.getBoundingClientRect();
      guest = { x: event.clientX - box.left, y: event.clientY - box.top };
      guestAt = performance.now();
    }
    function handleLeave() {
      guest = null;
    }
    root.addEventListener('pointermove', handleMove, { passive: true });
    root.addEventListener('pointerleave', handleLeave);

    feedRef.current = (at) => {
      if (isCalm) return;
      const spot = at ?? {
        x: width * (0.3 + 0.4 * Math.random()),
        y: height * (0.35 + 0.3 * Math.random()),
      };
      rings.push({ ...spot, age: 0, reach: 74 });
      if (crumbs.length < MAX_CRUMBS) crumbs.push({ ...spot, age: 0 });
    };

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      sight.disconnect();
      document.removeEventListener('visibilitychange', run);
      root.removeEventListener('pointermove', handleMove);
      root.removeEventListener('pointerleave', handleLeave);
    };
  }, [accent, isCalm]);

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const canvas = canvasRef.current;
    if (!canvas || !(event.target instanceof Element) || event.target.closest(BUSY)) return;
    // Selecting text is not feeding.
    if (window.getSelection()?.toString()) return;
    const box = canvas.getBoundingClientRect();
    feedRef.current({ x: event.clientX - box.left, y: event.clientY - box.top });
  }

  return (
    <FeedContext value={(at) => feedRef.current(at)}>
      <div ref={rootRef} style={style} className={className} onClick={handleClick}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <canvas ref={canvasRef} className="sticky top-0 block h-svh max-h-full w-full" />
        </div>
        {children}
      </div>
    </FeedContext>
  );
}

/** Feeds the fish without a pointer: a crumb somewhere near the middle. */
export function FeedButton({ className }: { className?: string }) {
  const feed = useContext(FeedContext);
  return (
    <button type="button" onClick={() => feed?.()} className={className}>
      Feed the fish
    </button>
  );
}
