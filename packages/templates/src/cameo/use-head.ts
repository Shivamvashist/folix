import type { AvatarId } from '@folix/schema';
import { type RefObject, useEffect, useState } from 'react';

import { AVATARS } from './avatar-data';
import { useCast } from './cast';
import { getPainter, type Pose } from './head-view';

const BLINK_MS = 190;
/** Between two blinks, and between two looks around when no pointer is there to follow. */
const BLINK_EVERY = [2600, 6400] as const;
const GLANCE_EVERY = [1800, 4200] as const;
/** After this long without a pointer moving, the head looks around by itself. */
const BORED_AFTER_MS = 3500;
const STIFF = { turn: 60, gaze: 210 };
const DAMP = { turn: 13, gaze: 25 };

const between = ([low, high]: readonly [number, number]) => low + Math.random() * (high - low);

type Spring = { at: number; speed: number; to: number };
const spring = (): Spring => ({ at: 0, speed: 0, to: 0 });

/** Moves a spring on. True while it still moves. */
function step(it: Spring, stiffness: number, damping: number, seconds: number): boolean {
  it.speed += (stiffness * (it.to - it.at) - damping * it.speed) * seconds;
  it.at += it.speed * seconds;
  return Math.abs(it.to - it.at) > 0.001 || Math.abs(it.speed) > 0.001;
}

/**
 * Brings a picture of a head to life on a canvas: it turns and looks after the pointer or after
 * whatever the page asks it to watch, blinks, and glances about when nothing happens. It draws
 * only while it is in view and something moves. Returns whether the canvas shows a head yet, and
 * a way to make it blink.
 */
export function useHead(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  avatar: AvatarId,
  isLive: boolean,
): { isReady: boolean; blink: () => void } {
  const cast = useCast();
  const [readyFor, setReadyFor] = useState<AvatarId | null>(null);
  const [signal] = useState<{ blink: (() => void) | null }>(() => ({ blink: null }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !isLive) return;
    let isGone = false;
    let isSeen = false;
    let isDrawn = false;
    let isWatching = false;
    let frame = 0;
    let last = 0;
    let blinkFrom = -Infinity;
    let movedAt = -Infinity;
    let blinkTimer: ReturnType<typeof setTimeout> | undefined;
    let glanceTimer: ReturnType<typeof setTimeout> | undefined;
    const [turnX, turnY, gazeX, gazeY] = [spring(), spring(), spring(), spring()];

    function draw(now: number) {
      frame = 0;
      const painter = getPainter();
      if (isGone || !painter || !canvas) return;
      // A steady step keeps the springs calm after a pause.
      const seconds = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      const moves = [
        step(turnX, STIFF.turn, DAMP.turn, seconds),
        step(turnY, STIFF.turn, DAMP.turn, seconds),
        step(gazeX, STIFF.gaze, DAMP.gaze, seconds),
        step(gazeY, STIFF.gaze, DAMP.gaze, seconds),
      ];
      const blinked = (now - blinkFrom) / BLINK_MS;
      const blink = blinked < 1 ? Math.sin(Math.max(0, blinked) * Math.PI) ** 0.7 : 0;
      const pose: Pose = {
        turnX: turnX.at,
        turnY: turnY.at,
        gazeX: gazeX.at,
        gazeY: gazeY.at,
        blink,
      };
      if (!painter.paint(canvas, avatar, pose)) {
        // The browser took the last painter away. This one has to load the pictures first.
        void painter.prepare(avatar).then((isLoaded) => isLoaded && wake());
        return;
      }
      if (!isDrawn) {
        isDrawn = true;
        setReadyFor(avatar);
      }
      if (isSeen && (blinked < 1 || moves.includes(true))) wake();
    }

    function wake() {
      if (!frame && isSeen && !isGone) frame = requestAnimationFrame(draw);
    }

    function lookBy(x: number, y: number) {
      gazeX.to = x;
      gazeY.to = y;
      turnX.to = x * 0.62;
      turnY.to = y * 0.5;
      wake();
    }

    function lookAt(x: number, y: number) {
      const box = canvas?.getBoundingClientRect();
      if (!box || box.width === 0) return;
      const eyes = AVATARS[avatar].eyes[0][1];
      const [dx, dy] = [x - (box.left + box.width / 2), y - (box.top + box.height * eyes)];
      const reach = Math.max(box.width, 260) * 0.95;
      lookBy(Math.tanh(dx / reach), Math.tanh(dy / reach));
    }

    function handleMove(event: PointerEvent) {
      if (isWatching) return;
      movedAt = performance.now();
      if (isSeen) lookAt(event.clientX, event.clientY);
    }

    function blink() {
      blinkFrom = performance.now();
      wake();
    }
    signal.blink = blink;

    function planBlink() {
      blinkTimer = setTimeout(() => {
        blink();
        // Now and then twice, as people do.
        if (Math.random() < 0.2) setTimeout(blink, BLINK_MS + 70);
        planBlink();
      }, between(BLINK_EVERY));
    }

    function planGlance() {
      glanceTimer = setTimeout(() => {
        if (!isWatching && performance.now() - movedAt > BORED_AFTER_MS) {
          const isBack = Math.random() < 0.4;
          lookBy(isBack ? 0 : Math.random() * 1.5 - 0.75, isBack ? 0 : Math.random() * 0.9 - 0.35);
        }
        planGlance();
      }, between(GLANCE_EVERY));
    }

    function fit() {
      if (!canvas) return;
      const { width, height } = AVATARS[avatar];
      const density = Math.min(window.devicePixelRatio || 1, 2);
      // Past the size of the picture there is nothing more to show.
      const wide = Math.round(Math.min(canvas.clientWidth * density, width * 1.25));
      const tall = Math.round((wide * height) / width);
      if (wide > 0 && (canvas.width !== wide || canvas.height !== tall)) {
        canvas.width = wide;
        canvas.height = tall;
        if (frame) cancelAnimationFrame(frame);
        draw(performance.now());
      }
    }

    const resizing = new ResizeObserver(() => {
      if (isDrawn) fit();
    });
    const seeing = new IntersectionObserver(([entry]) => {
      isSeen = entry?.isIntersecting ?? false;
      clearTimeout(blinkTimer);
      clearTimeout(glanceTimer);
      if (!isSeen) return;
      planBlink();
      planGlance();
      if (isDrawn) {
        wake();
        return;
      }
      void getPainter()
        ?.prepare(avatar)
        .then((isLoaded) => {
          if (isLoaded && !isGone && !isDrawn) fit();
        });
    });
    seeing.observe(canvas);
    resizing.observe(canvas);
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleMove, { passive: true });
    const stopWatching = cast.onWatch((point) => {
      isWatching = point !== null;
      if (point && isSeen) lookAt(point.x, point.y);
    });

    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
      clearTimeout(blinkTimer);
      clearTimeout(glanceTimer);
      seeing.disconnect();
      resizing.disconnect();
      stopWatching();
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleMove);
      signal.blink = null;
    };
  }, [avatar, canvasRef, cast, isLive, signal]);

  return { isReady: isLive && readyFor === avatar, blink: () => signal.blink?.() };
}
