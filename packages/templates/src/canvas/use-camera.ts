'use client';

import { animate, motionValue, useReducedMotion } from 'motion/react';
import { type RefObject, useEffect, useState } from 'react';

/**
 * The canvas camera: where the board is and how far it is zoomed. Position and zoom are motion
 * values, so moving the camera never re-renders React; the board and the minimap read them
 * directly. Every move is clamped, so the board can never be lost off screen.
 */

export type Rect = { x: number; y: number; width: number; height: number };
export type View = { x: number; y: number; scale: number };

export const MIN_SCALE = 0.2;
export const MAX_SCALE = 1.6;
/** How far past its edge the board may be dragged, in screen pixels. */
const EDGE = 180;
const SPRING = { type: 'spring', stiffness: 95, damping: 20, mass: 1 } as const;

function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

function clampAxis(position: number, view: number, content: number): number {
  if (content + EDGE * 2 <= view) return (view - content) / 2;
  return Math.min(EDGE, Math.max(view - content - EDGE, position));
}

/**
 * One camera per canvas, made once, so effects and handlers can depend on it without running
 * again on every render.
 */
export function useCamera(
  viewportRef: RefObject<HTMLElement | null>,
  boardRef: RefObject<HTMLElement | null>,
) {
  const prefersReducedMotion = useReducedMotion();
  const [camera] = useState(() => createCamera(viewportRef, boardRef));
  useEffect(() => {
    camera.setReducedMotion(Boolean(prefersReducedMotion));
  }, [camera, prefersReducedMotion]);
  return camera;
}

function createCamera(viewportRef: RefObject<HTMLElement | null>, boardRef: RefObject<HTMLElement | null>) {
  const x = motionValue(0);
  const y = motionValue(0);
  const scale = motionValue(1);
  let prefersReducedMotion = false;
  let glide = 0;

  function measure() {
    const viewport = viewportRef.current;
    const board = boardRef.current;
    return {
      vw: viewport?.clientWidth ?? 0,
      vh: viewport?.clientHeight ?? 0,
      bw: board?.offsetWidth ?? 0,
      bh: board?.offsetHeight ?? 0,
    };
  }

  function clamp(view: View): View {
    const { vw, vh, bw, bh } = measure();
    const nextScale = clampScale(view.scale);
    return {
      scale: nextScale,
      x: clampAxis(view.x, vw, bw * nextScale),
      y: clampAxis(view.y, vh, bh * nextScale),
    };
  }

  function stop() {
    cancelAnimationFrame(glide);
    x.stop();
    y.stop();
    scale.stop();
  }

  function current(): View {
    return { x: x.get(), y: y.get(), scale: scale.get() };
  }

  function moveTo(view: View, animated = true) {
    stop();
    const next = clamp(view);
    if (!animated || prefersReducedMotion) {
      x.set(next.x);
      y.set(next.y);
      scale.set(next.scale);
      return;
    }
    void animate(x, next.x, SPRING);
    void animate(y, next.y, SPRING);
    void animate(scale, next.scale, SPRING);
  }

  /** The view that shows a whole rectangle of the board, no larger than `maxScale`. */
  function viewOf(rect: Rect, padding: number, maxScale: number): View {
    const { vw, vh } = measure();
    const fit = Math.min((vw - padding * 2) / rect.width, (vh - padding * 2) / rect.height);
    const nextScale = clampScale(Math.min(maxScale, fit));
    return {
      scale: nextScale,
      x: vw / 2 - (rect.x + rect.width / 2) * nextScale,
      y: vh / 2 - (rect.y + rect.height / 2) * nextScale,
    };
  }

  /** Flies to one frame at reading size. A frame taller than the screen is shown from its top. */
  function focus(rect: Rect, animated = true) {
    const { vw, vh } = measure();
    const padding = 72;
    const nextScale = clampScale(Math.min(1, (vw - padding * 2) / rect.width));
    const isTall = rect.height * nextScale > vh - padding * 2;
    moveTo(
      {
        scale: nextScale,
        x: vw / 2 - (rect.x + rect.width / 2) * nextScale,
        y: isTall ? padding - (rect.y - 28) * nextScale : vh / 2 - (rect.y + rect.height / 2) * nextScale,
      },
      animated,
    );
  }

  function fit(animated = true) {
    const { bw, bh } = measure();
    moveTo(viewOf({ x: 0, y: 0, width: bw, height: bh }, 40, 1), animated);
  }

  /** Zooms by a factor, keeping the point under `origin` (screen pixels) where it is. */
  function zoomBy(factor: number, origin?: { x: number; y: number }, animated = false) {
    const { vw, vh } = measure();
    const point = origin ?? { x: vw / 2, y: vh / 2 };
    const view = current();
    const nextScale = clampScale(view.scale * factor);
    const ratio = nextScale / view.scale;
    moveTo(
      { scale: nextScale, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio },
      animated,
    );
  }

  function panBy(dx: number, dy: number, animated = false) {
    const view = current();
    moveTo({ ...view, x: view.x + dx, y: view.y + dy }, animated);
  }

  /** Keeps moving after a fling, slowing down until it stops. Velocity is in pixels per millisecond. */
  function glideFrom(velocityX: number, velocityY: number) {
    stop();
    if (prefersReducedMotion) return;
    let vx = velocityX;
    let vy = velocityY;
    let last = performance.now();
    const step = (now: number) => {
      const elapsed = Math.min(48, now - last);
      last = now;
      const decay = Math.pow(0.93, elapsed / 16);
      vx *= decay;
      vy *= decay;
      const next = clamp({ ...current(), x: x.get() + vx * elapsed, y: y.get() + vy * elapsed });
      x.set(next.x);
      y.set(next.y);
      if (Math.abs(vx) + Math.abs(vy) > 0.02) glide = requestAnimationFrame(step);
    };
    glide = requestAnimationFrame(step);
  }

  function setReducedMotion(value: boolean) {
    prefersReducedMotion = value;
  }

  return {
    x,
    y,
    scale,
    clamp,
    stop,
    current,
    moveTo,
    focus,
    fit,
    zoomBy,
    panBy,
    glideFrom,
    setReducedMotion,
  };
}

export type Camera = ReturnType<typeof createCamera>;
