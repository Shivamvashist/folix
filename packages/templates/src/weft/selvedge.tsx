'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';

import { createClothView, type Threads } from './cloth-view';
import { createPalette } from './yarn';

type SelvedgeProps = {
  /** What the mill weaves along the edge of the bolt: name, role, place. */
  words: readonly string[];
  accent: string;
  isStill: boolean;
};

/** Thread width and lettering, in CSS pixels. */
const PITCH = 2;
const LETTERS = 25;
const GAP = 30;
/** How far the edge runs on while the first screens scroll by. */
const TRAVEL = 260;

/**
 * The lettered edge of the cloth, as fine suiting has: the name and role woven into a narrow
 * band that runs on as the page scrolls. It repeats what is written elsewhere, so screen
 * readers skip it.
 */
export function Selvedge({ words, accent, isStill }: SelvedgeProps) {
  const shouldReduceMotion = useReducedMotion();
  const isCalm = isStill || Boolean(shouldReduceMotion);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { scrollY } = useScroll();
  const x = useTransform(scrollY, [0, 1100], [0, -TRAVEL], { clamp: true });
  const text = words.join('\n');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const palette = createPalette(accent);
    const lines = text.split('\n').filter((line) => line.trim() !== '');

    function trace({ columns, rows, pitch }: Threads) {
      const drawing = document.createElement('canvas');
      [drawing.width, drawing.height] = [columns, rows];
      const context = drawing.getContext('2d');
      if (!context || !canvas || lines.length === 0) return null;
      const style = getComputedStyle(canvas);
      context.scale(1 / pitch, 1 / pitch);
      context.font = `${style.fontWeight} ${LETTERS}px ${style.fontFamily}`;
      const [width, height] = [columns * pitch, rows * pitch];
      const baseline = Math.round((height + LETTERS * 0.7) / 2 / pitch) * pitch;
      for (let at = GAP, turn = 0; at < width; turn++) {
        const word = (lines[turn % lines.length] ?? '').toUpperCase();
        context.fillText(word, at, baseline);
        at += context.measureText(word).width + GAP;
        // A knot between one word and the next.
        context.fillRect(
          Math.round(at / pitch) * pitch,
          Math.round(height / 2 / pitch - 2) * pitch,
          pitch * 4,
          pitch * 4,
        );
        at += pitch * 4 + GAP;
      }
      return drawing;
    }

    const view = createClothView({
      canvas,
      pitch: PITCH,
      seconds: 0,
      trace,
      figureInk: palette.accent,
      drape: 0.6,
    });
    view.show(accent, () => ({ draft: ['10', '01'], warp: [palette.ink], weft: [palette.ink] }));
    let isGone = false;
    void document.fonts.ready.then(() => {
      if (!isGone) view.retrace();
    });
    return () => {
      isGone = true;
      view.destroy();
    };
  }, [accent, text]);

  return (
    <div aria-hidden="true" className="overflow-clip bg-[oklch(0.25_0.03_265)]">
      <motion.div style={{ x: isCalm ? 0 : x, width: `calc(100% + ${TRAVEL}px)` }}>
        <canvas ref={canvasRef} className="block h-[3.25rem] w-full font-weft font-(weight:--weft-weight)" />
      </motion.div>
    </div>
  );
}
