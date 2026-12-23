'use client';

import { type PointerEvent, useEffect, useRef, useState } from 'react';

import { CAPS, FAINT, INK_VALUE, LINE } from './style';

type Point = { x: number; y: number };
type Stroke = { points: Point[]; endedAt: number | null };

/** How long a finished stroke stays before it starts to fade, and how long the fade takes. */
const HOLD_MS = 2600;
const FADE_MS = 1600;

/**
 * A strip of paper a visitor can doodle on. Strokes are drawn in ink and fade away a few
 * seconds after the pen lifts, so the margin is always clean again. Nothing is saved or sent.
 * Works with a mouse, a pen or a finger.
 */
export function DoodlePad() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const frame = useRef(0);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      draw();
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
    // `draw` only reads refs, so the canvas is set up once.
  }, []);

  function draw() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const ratio = canvas.width / Math.max(1, canvas.clientWidth);
    const now = performance.now();
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    context.strokeStyle = INK_VALUE;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = 2.4;

    strokes.current = strokes.current.filter(
      (stroke) => stroke.endedAt === null || now - stroke.endedAt < HOLD_MS + FADE_MS,
    );
    for (const stroke of strokes.current) {
      const age = stroke.endedAt === null ? 0 : now - stroke.endedAt;
      context.globalAlpha = age <= HOLD_MS ? 1 : 1 - (age - HOLD_MS) / FADE_MS;
      const [first, ...rest] = stroke.points;
      if (!first) continue;
      context.beginPath();
      context.moveTo(first.x, first.y);
      // Curves through the midpoints, so fast strokes still look like a pen, not a polyline.
      rest.forEach((point, index) => {
        const next = rest[index + 1];
        if (next) context.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
        else context.lineTo(point.x, point.y);
      });
      if (rest.length === 0) context.lineTo(first.x + 0.1, first.y);
      context.stroke();
    }
    if (strokes.current.length > 0) frame.current = requestAnimationFrame(draw);
  }

  function pointOf(event: PointerEvent<HTMLCanvasElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = rect.width / Math.max(1, event.currentTarget.clientWidth);
    return { x: (event.clientX - rect.left) / scale, y: (event.clientY - rect.top) / scale };
  }

  return (
    <figure className="mt-12">
      <div className={`relative rounded-2xl border border-dashed ${LINE}`}>
        <canvas
          ref={canvasRef}
          data-ink="draw"
          aria-label="Doodle pad. Draw here; drawings fade on their own and are not saved."
          role="img"
          className="block h-36 w-full cursor-crosshair touch-none"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            strokes.current.push({ points: [pointOf(event)], endedAt: null });
            setHasDrawn(true);
            cancelAnimationFrame(frame.current);
            frame.current = requestAnimationFrame(draw);
          }}
          onPointerMove={(event) => {
            const stroke = strokes.current.at(-1);
            if (!stroke || stroke.endedAt !== null || !event.currentTarget.hasPointerCapture(event.pointerId))
              return;
            stroke.points.push(pointOf(event));
          }}
          onPointerUp={() => {
            const stroke = strokes.current.at(-1);
            if (stroke && stroke.endedAt === null) stroke.endedAt = performance.now();
          }}
          onPointerCancel={() => {
            const stroke = strokes.current.at(-1);
            if (stroke && stroke.endedAt === null) stroke.endedAt = performance.now();
          }}
        />
        <p
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex items-center justify-center font-ink text-lg italic transition-opacity duration-700 ${FAINT} ${hasDrawn ? 'opacity-0' : 'opacity-100'}`}
        >
          Doodle in the margin
        </p>
      </div>
      <figcaption className={`mt-2 ${CAPS} ${FAINT}`}>It fades on its own. Nothing is kept.</figcaption>
    </figure>
  );
}
