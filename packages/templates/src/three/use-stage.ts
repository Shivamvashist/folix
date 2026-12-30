'use client';

import { type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react';

import type { Act, View } from './act';
import { pause } from './pause';

type StageOptions<Scene extends Act> = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** Makes the scene. Called once the stage is nearly on screen, so nobody waits for what they never see. */
  create: () => Promise<Scene>;
  /** Something that changes when the scene has to be made again. */
  sceneKey: string;
  /** How far the page has read past the scene, 0 to 1. Asked while it scrolls. */
  measure?: () => number;
  /** Nothing moves by itself, as in the editor. */
  isCalm: boolean;
};

export type StageState = 'waiting' | 'drawn' | 'flat';

/** The most pixels drawn for each pixel of the page, and the most in one picture. */
const SHARPEST = 2;
const MOST_PIXELS = 2_200_000;
/** A machine that takes longer than this for a picture gets smaller ones, down to a share of the size. */
const SLOW_MS = 30;
const SLOW_FRAMES = 40;
const COARSEST = 0.5;
/** The time between two pictures while a scene rests. */
const REST_MS = 30;
/** After a pause, time starts again where it was: nothing jumps. */
const LONGEST_STEP = 0.05;

/**
 * Puts a scene on a canvas. It is loaded after the text, drawn only while it is on screen and moves,
 * and tidied away with the page. Without WebGL the state is `flat`, and the page shows a plain shape.
 */
export function useStage<Scene extends Act>(options: StageOptions<Scene>) {
  const { canvasRef, sceneKey, isCalm } = options;
  const [state, setState] = useState<StageState>('waiting');
  const stage = useRef<{ act: Scene; wake: () => void } | null>(null);
  const create = useEffectEvent(options.create);
  const measure = useEffectEvent(() => options.measure?.() ?? 0);
  const getCalm = useEffectEvent(() => isCalm);
  const hasMeasure = options.measure !== undefined;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isStill = canvas.closest('[inert]') !== null;
    let act: Scene | null = null;
    let isGone = false;
    let isNear = false;
    let isMaking = false;
    let isShown = false;
    let frame = 0;
    let last = 0;
    let quality = 1;
    const pace = { count: 0, total: 0 };

    const view = (): View => ({
      progress: isStill ? 0 : measure(),
      isCalm: getCalm() || calm.matches,
      isStill,
    });
    const draw = () => {
      if (!act || !canvas) return;
      if (act.draw(canvas)) setState('drawn');
      else setState('flat');
    };
    const step = (now: number) => {
      frame = 0;
      if (!act) return;
      const passed = now - last;
      if (act.isResting && passed < REST_MS) {
        frame = requestAnimationFrame(step);
        return;
      }
      last = now;
      const isMoving = act.step(Math.min(LONGEST_STEP, passed / 1000), view());
      draw();
      if (!act.isResting) judge(passed);
      if (isMoving && isShown && !document.hidden) frame = requestAnimationFrame(step);
    };
    /** Smaller pictures, once a whole row of them came too slowly. */
    const judge = (passed: number) => {
      if (passed > 250 || quality <= COARSEST) return;
      pace.count += 1;
      pace.total += passed;
      if (pace.count < SLOW_FRAMES) return;
      const isSlow = pace.total / pace.count > SLOW_MS;
      pace.count = pace.total = 0;
      if (!isSlow) return;
      quality = Math.max(COARSEST, quality * 0.75);
      fit();
    };
    const wake = () => {
      if (frame !== 0 || !act || !isShown) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const fit = () => {
      const [width, height] = [canvas.clientWidth, canvas.clientHeight];
      if (!act || width === 0 || height === 0) return;
      const sharp =
        quality * Math.min(SHARPEST, window.devicePixelRatio || 1, Math.sqrt(MOST_PIXELS / (width * height)));
      canvas.width = Math.round(width * sharp);
      canvas.height = Math.round(height * sharp);
      act.resize(width, height);
      // A new size empties a canvas: fill it before anybody sees that.
      act.step(0, view());
      draw();
      wake();
    };
    const make = async () => {
      if (isMaking || act) return;
      isMaking = true;
      const made = await create().catch(() => null);
      await pause();
      if (made && !isGone) await made.prepare().catch(() => undefined);
      if (isGone || !made) {
        made?.dispose();
        if (!isGone) setState('flat');
        return;
      }
      act = made;
      stage.current = { act: made, wake };
      fit();
    };

    const near = new IntersectionObserver(
      ([entry]) => {
        isNear ||= entry?.isIntersecting ?? false;
        if (isNear) void make();
      },
      { rootMargin: '70% 0px' },
    );
    const shown = new IntersectionObserver(([entry]) => {
      isShown = entry?.isIntersecting ?? false;
      wake();
    });
    const sized = new ResizeObserver(fit);
    near.observe(canvas);
    shown.observe(canvas);
    sized.observe(canvas);
    // The page may scroll in the window or in a box of the editor: scrolling is heard on its way down.
    if (hasMeasure && !isStill) window.addEventListener('scroll', wake, { passive: true, capture: true });
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', wake);
    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
      near.disconnect();
      shown.disconnect();
      sized.disconnect();
      window.removeEventListener('scroll', wake, { capture: true });
      document.removeEventListener('visibilitychange', wake);
      calm.removeEventListener('change', wake);
      stage.current = null;
      act?.dispose();
    };
  }, [canvasRef, sceneKey, hasMeasure]);

  useEffect(() => stage.current?.wake(), [isCalm]);

  return { state, stage };
}

/** A point of a canvas as three.js counts it: -1 to 1, from the bottom left. */
export function toPoint(event: { clientX: number; clientY: number }, canvas: HTMLElement) {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * 2 - 1,
    y: 1 - ((event.clientY - box.top) / box.height) * 2,
  };
}
