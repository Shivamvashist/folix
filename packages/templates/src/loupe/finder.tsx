'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';

type FinderProps = { isStill: boolean; className?: string; children: ReactNode };

const SNAP = { type: 'spring', stiffness: 260, damping: 28 } as const;
const CORNER = 'absolute size-4 border-(--ink) transition-[scale] duration-200';

/**
 * A list seen through a viewfinder: four corners stand around the piece that is being read, and
 * jump to another one when it is pointed at. Marked with `data-piece` are the pieces.
 */
export function Finder({ isStill, className = '', children }: FinderProps) {
  const root = useRef<HTMLDivElement>(null);
  const isCalm = useReducedMotion();
  const [box, setBox] = useState<{ top: number; height: number } | null>(null);
  const pointed = useRef<HTMLElement | null>(null);
  const reading = useRef<HTMLElement | null>(null);

  function frame() {
    const piece = pointed.current ?? reading.current;
    if (!piece || !root.current) return;
    const top = piece.getBoundingClientRect().top - root.current.getBoundingClientRect().top;
    setBox({ top, height: piece.offsetHeight });
  }

  useEffect(() => {
    const element = root.current;
    if (!element || isStill) return;
    const pieces = [...element.querySelectorAll<HTMLElement>('[data-piece]')];
    const seen = new Set<Element>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) seen.add(entry.target);
          else seen.delete(entry.target);
        }
        reading.current = pieces.filter((piece) => seen.has(piece)).at(-1) ?? reading.current;
        frame();
      },
      { rootMargin: '-35% 0px -55% 0px' },
    );
    const resize = new ResizeObserver(frame);
    for (const piece of pieces) {
      watch.observe(piece);
      resize.observe(piece);
    }
    return () => {
      watch.disconnect();
      resize.disconnect();
    };
  }, [isStill]);

  function point(event: PointerEvent) {
    if (isStill || event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
    const piece = event.target.closest<HTMLElement>('[data-piece]');
    if (piece === pointed.current) return;
    pointed.current = piece;
    frame();
  }

  return (
    <div
      ref={root}
      onPointerOver={point}
      onPointerLeave={() => {
        pointed.current = null;
        frame();
      }}
      className={`group/finder relative ${className}`}
    >
      {box ? (
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{ top: box.top, height: box.height }}
          transition={isCalm ? { duration: 0 } : SNAP}
          className="pointer-events-none absolute -inset-x-[2.4cqi]"
        >
          <span className={`${CORNER} -top-6 left-0 border-t-2 border-l-2`} />
          <span className={`${CORNER} -top-6 right-0 border-t-2 border-r-2`} />
          <span className={`${CORNER} -bottom-6 left-0 border-b-2 border-l-2`} />
          <span className={`${CORNER} right-0 -bottom-6 border-r-2 border-b-2`} />
        </motion.div>
      ) : null}
      {children}
    </div>
  );
}

/** A title that comes into focus on its way up the window. */
export function InFocus({ isStill, children }: { isStill: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const isCalm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 1', 'start 0.68'] });
  const filter = useTransform(scrollYProgress, (at) => (at >= 1 ? 'none' : `blur(${(1 - at) * 9}px)`));
  const opacity = useTransform(scrollYProgress, [0, 1], [0.45, 1]);
  return (
    <motion.div ref={ref} style={isStill || isCalm ? undefined : { filter, opacity }}>
      {children}
    </motion.div>
  );
}
