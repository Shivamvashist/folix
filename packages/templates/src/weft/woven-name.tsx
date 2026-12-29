'use client';

import { useReducedMotion } from 'motion/react';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';

import type { FittedName } from '../fit-name';
import { createClothView, type Threads } from './cloth-view';
import { canWeave, type Weave } from './loom';
import { TITLE } from './style';
import { traceText } from './trace-text';
import { blend, createPalette, type Palette } from './yarn';

type WovenNameProps = {
  /** The name set for a narrow page and for a wide one. */
  narrow: FittedName;
  wide: FittedName;
  /** The owner's accent, as a CSS colour. */
  accent: string;
  /** The editable name, shown on finished cloth instead of a woven one. */
  field?: ReactNode;
};

/** Threads are this wide on a wide page. Smaller names get finer thread so they still read. */
const PITCH = 5;
const THREADS_PER_EM = 27;
const FINEST = 2.25;
const FONT_WAIT_MS = 700;

/** One colour, in the diagonal weave of good coat cloth. */
const groundWeave = ({ accent, wool }: Palette): Weave => ({
  draft: ['1100', '0110', '0011', '1001'],
  warp: [accent],
  weft: [blend(accent, wool, 0.12)],
});

/**
 * The name, woven into a bolt of cloth in the owner's accent. It is a real heading first: the
 * loom traces it where the browser laid it out and weaves over it, line by line, so without
 * WebGL, or with a name too long to read in thread, the heading itself is simply what you see.
 */
export function WovenName({ narrow, wide, accent, field }: WovenNameProps) {
  const shouldReduceMotion = useReducedMotion();
  const isStill = field !== undefined;
  const isCalm = isStill || Boolean(shouldReduceMotion);
  const hostRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPrinted, setIsPrinted] = useState(isStill);
  const text = `${narrow.lines.join('|')}/${wide.lines.join('|')}`;

  useEffect(() => {
    const [host, name, canvas] = [hostRef.current, nameRef.current, canvasRef.current];
    if (!host || !name || !canvas) return;
    if (!canWeave()) return;
    const palette = createPalette(accent);

    function trace(threads: Threads) {
      if (isStill || !host || !name) return null;
      const figure = traceText(name, host, threads);
      setIsPrinted(figure === null);
      return figure;
    }

    const view = createClothView({
      canvas,
      pitch: () => {
        const size = parseFloat(getComputedStyle(name).fontSize);
        return Math.max(FINEST, Math.min(PITCH, size / THREADS_PER_EM));
      },
      trace,
      figureInk: palette.ink,
      onPlain: () => setIsPrinted(true),
      drape: 2,
      seconds: isCalm ? 0 : 1.7,
      delay: 0.15,
      host: isCalm ? undefined : host,
    });
    // Weaving starts once the real font is here, so the letters do not change half way down. A
    // slow font is not waited for: the name is traced again when it arrives.
    let isGone = false;
    const start = () => !isGone && view.show(accent, () => groundWeave(palette));
    const timer = window.setTimeout(start, FONT_WAIT_MS);
    void document.fonts.ready.then(() => {
      if (isGone) return;
      window.clearTimeout(timer);
      view.retrace();
      start();
    });
    return () => {
      isGone = true;
      window.clearTimeout(timer);
      view.destroy();
    };
  }, [accent, isCalm, isStill, text]);

  return (
    <div
      ref={hostRef}
      className="relative isolate touch-pan-y overflow-hidden bg-(--t-accent) bg-[repeating-linear-gradient(90deg_in_srgb,oklch(0.25_0.03_265/0.1)_0_1px,transparent_1px_5px),repeating-linear-gradient(0deg_in_srgb,oklch(0.25_0.03_265/0.1)_0_1px,transparent_1px_5px)]"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
      <h1
        ref={nameRef}
        style={{ '--narrow': `${narrow.size}cqi`, '--wide': `${wide.size}cqi` } as CSSProperties}
        className={`relative flex min-h-[70cqi] flex-col justify-end px-[4cqi] pt-[16cqi] pb-[5cqi] text-(length:--narrow) leading-[0.9] [overflow-wrap:anywhere] text-[oklch(0.25_0.03_265)] @3xl:min-h-[37cqi] @3xl:pt-[8cqi] @3xl:pb-[2.6cqi] @3xl:text-(length:--wide) ${isPrinted ? '' : '-z-10'} ${TITLE}`}
      >
        {field ?? (
          <>
            <Lines name={narrow} className="@3xl:hidden" />
            <Lines name={wide} className="hidden @3xl:block" />
          </>
        )}
      </h1>
    </div>
  );
}

function Lines({ name, className }: { name: FittedName; className: string }) {
  return (
    <span className={className}>
      {name.lines.map((line, index) => (
        <span key={index} className="block">
          {line}{' '}
        </span>
      ))}
    </span>
  );
}
