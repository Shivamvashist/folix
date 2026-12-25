'use client';

import { animate, useMotionValue, useReducedMotion } from 'motion/react';
import { type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from 'react';

import type { SheetSize } from './glass';

type Point = { x: number; y: number };

/** Following a hand must feel attached to it; travelling alone should take its time. */
const FOLLOW = { type: 'spring', stiffness: 620, damping: 48, mass: 0.7 } as const;
const GLIDE = { type: 'spring', stiffness: 70, damping: 17 } as const;
/** How long the glass stays where the pointer left it before it goes back to the page being read. */
const LINGER_MS = 450;

/** Size of the running text in a frame and where its first line starts, in frame widths. */
const RUNNING_TEXT = 0.047;
const FIRST_LINE = { x: 0.06, y: 0.2 };
/** Where the middle of the glass lies from there, in lens radii: more across than down. */
const READING = { x: 0.76, y: 0.53 };
/** Running text should look this large under the glass, in pixels. */
const READABLE = 12;
/** The share of a frame's width that shows at once. Less gives larger letters, but cut lines. */
const LEAST_SEEN = 0.66;
const MOST_SEEN = 0.78;
/** Never less than this, or it would not feel like a glass. */
const LEAST_MAGNIFIED = 1.7;
/** On the first row the glass may lie this far over the strip, in sheet widths: below the name. */
const OVER_STRIP = 0.045;

/**
 * The lens, its rim and how much it enlarges, for a sheet this wide. On a very full sheet the
 * glass is a little smaller, so it still rests on one frame and not between two rows.
 */
function toOptics(width: number, columns: number) {
  const lens = Math.round(Math.max(118, Math.min(224, width * Math.min(0.36, 1.7 / columns))));
  const rim = lens < 160 ? 13 : 17;
  const seen = Math.max(LEAST_SEEN, Math.min(MOST_SEEN, (lens * RUNNING_TEXT) / READABLE));
  const frame = Math.max(1, width * 0.96) / columns;
  return { lens, rim, magnify: Math.max(LEAST_MAGNIFIED, lens / (frame * seen)) };
}

type UseGlassOptions = {
  sheetRef: RefObject<HTMLElement | null>;
  framesRef: RefObject<(HTMLElement | null)[]>;
  columns: number;
  /** The frame to rest on while no hand has the glass. */
  current: number;
  isStill: boolean;
};

/**
 * Moves the glass over the sheet. It follows a mouse, is picked up by a finger, and otherwise
 * glides to whatever is being read. Everything is measured on the page when it is needed, so it
 * also holds inside a preview that is shown smaller than it is.
 *
 * Where the glass lies and what it looks at are two points. Under a hand they are the same. At
 * rest it lies clear of the name and on the page, but looks at the first letter of the frame,
 * the way a real loupe shifts its picture when it is seen from an angle.
 */
export function useGlass({ sheetRef, framesRef, columns, current, isStill }: UseGlassOptions) {
  const shouldReduceMotion = useReducedMotion();
  const [size, setSize] = useState<SheetSize | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const lookX = useMotionValue(0);
  const lookY = useMotionValue(0);
  /** True while a hand has the glass, so reading along does not pull it away. */
  const isHeldRef = useRef(false);
  /** The frame to go back to. The pointer may have moved on to another text in the meantime. */
  const currentRef = useRef(current);
  const grabRef = useRef<{ dx: number; dy: number; isMoved: boolean } | null>(null);
  const width = size?.width ?? 0;
  const isReady = size !== null;

  const move = useCallback(
    (to: Point, spring: typeof FOLLOW | typeof GLIDE, look: Point = to) => {
      const moves = [
        [x, to.x],
        [y, to.y],
        [lookX, look.x],
        [lookY, look.y],
      ] as const;
      for (const [value, target] of moves) {
        if (shouldReduceMotion) value.jump(target);
        else animate(value, target, spring);
      }
    },
    [lookX, lookY, shouldReduceMotion, x, y],
  );

  /** Where a frame is on the sheet, in the sheet's own pixels. */
  const measure = useCallback(
    (index: number) => {
      const [sheet, frame] = [sheetRef.current, framesRef.current[index]];
      if (!sheet || !frame) return null;
      const [around, box] = [sheet.getBoundingClientRect(), frame.getBoundingClientRect()];
      const shown = around.width / sheet.offsetWidth || 1;
      const page = sheet.closest('[data-table]')?.getBoundingClientRect();
      return {
        left: (box.left - around.left) / shown,
        top: (box.top - around.top) / shown,
        width: box.width / shown,
        height: box.height / shown,
        /** How far the sheet is from the side of the page. */
        margin: (around.left - (page?.left ?? 0)) / shown,
      };
    },
    [framesRef, sheetRef],
  );

  /** Rests the glass where reading a frame starts: on the page, and clear of the name. */
  const restOn = useCallback(
    (index: number) => {
      const frame = measure(index);
      if (!frame) return;
      const { lens, rim, magnify } = toOptics(width, columns);
      const radius = lens / magnify / 2;
      const look = {
        x: frame.left + frame.width * FIRST_LINE.x + radius * READING.x,
        y: frame.top + frame.width * FIRST_LINE.y + radius * READING.y,
      };
      const clear = index < columns ? frame.top + lens / 2 + rim - width * OVER_STRIP : 0;
      // Near the side of a narrow page the rim may slip off the edge, but the lens never does.
      const to = { x: Math.max(look.x, lens / 2 - frame.margin), y: Math.max(look.y, clear) };
      move(to, GLIDE, look);
    },
    [columns, measure, move, width],
  );

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet || isStill) return;
    const observer = new ResizeObserver(() => {
      setSize({ width: sheet.offsetWidth, height: sheet.offsetHeight });
    });
    observer.observe(sheet);
    return () => observer.disconnect();
  }, [isStill, sheetRef]);

  // The glass slides up from below the sheet once it knows how large the sheet is.
  useEffect(() => {
    if (!isReady) return;
    for (const value of [x, lookX]) value.jump(width * 0.42);
    for (const value of [y, lookY]) value.jump(width * 1.3);
  }, [isReady, lookX, lookY, width, x, y]);

  useEffect(() => {
    currentRef.current = current;
    if (isReady && !isHeldRef.current) restOn(current);
  }, [current, isReady, restOn]);

  function toPoint(event: PointerEvent): Point | null {
    const sheet = sheetRef.current;
    if (!sheet) return null;
    const box = sheet.getBoundingClientRect();
    const shown = box.width / sheet.offsetWidth || 1;
    return { x: (event.clientX - box.left) / shown, y: (event.clientY - box.top) / shown };
  }

  /** The frame the glass looks at, or the nearest one. */
  function findUnder(): number {
    const nearest = { index: 0, distance: Infinity };
    framesRef.current.forEach((_, index) => {
      const frame = measure(index);
      if (!frame) return;
      const across = Math.max(frame.left - lookX.get(), 0, lookX.get() - frame.left - frame.width);
      const down = Math.max(frame.top - lookY.get(), 0, lookY.get() - frame.top - frame.height);
      const distance = Math.hypot(across, down);
      if (distance < nearest.distance) Object.assign(nearest, { index, distance });
    });
    return nearest.index;
  }

  const overSheet = {
    onPointerMove(event: PointerEvent) {
      const point = event.pointerType === 'touch' ? null : toPoint(event);
      if (!point) return;
      isHeldRef.current = true;
      move(point, FOLLOW);
    },
    onPointerLeave() {
      isHeldRef.current = false;
      window.setTimeout(() => {
        if (!isHeldRef.current) restOn(currentRef.current);
      }, LINGER_MS);
    },
  };

  const onGlass = {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      const point = event.pointerType === 'mouse' ? null : toPoint(event);
      if (!point) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      isHeldRef.current = true;
      grabRef.current = { dx: x.get() - point.x, dy: y.get() - point.y, isMoved: false };
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const [grab, point] = [grabRef.current, toPoint(event)];
      if (!grab || !point) return;
      const to = { x: point.x + grab.dx, y: point.y + grab.dy };
      if (Math.hypot(to.x - x.get(), to.y - y.get()) > 4) grab.isMoved = true;
      move(to, FOLLOW);
    },
    onPointerUp() {
      const grab = grabRef.current;
      grabRef.current = null;
      isHeldRef.current = false;
      // A tap on the glass opens the page under it.
      if (grab && !grab.isMoved) framesRef.current[findUnder()]?.click();
    },
  };

  const place = { x, y, lookX, lookY };
  return { place, size, optics: toOptics(width, columns), restOn, overSheet, onGlass };
}
