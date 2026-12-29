'use client';

import { motion, useMotionValueEvent, useReducedMotion } from 'motion/react';
import {
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';

import { readHash, WRITING } from '../page';
import { GuestCursor } from './guest-cursor';
import { Hint, Layers, Minimap, TopBar } from './overlays';
import { BOARD_DOTS } from './style';
import { type Camera, type Rect, useCamera } from './use-camera';

type StageProps = {
  frames: { id: string; label: string }[];
  ownerName: string;
  isEditing: boolean;
  /** The board's columns of frames, rendered on the server. */
  children: ReactNode;
};

/** Container width from which the board is a canvas (matches `@3xl`, 48rem). Narrower, it is a list. */
const CANVAS_PX = 768;
/** Pressing these never drags the board: they have their own job. */
const OWN_POINTER = `a, button, label, [data-no-pan], ${WRITING}`;
/** How near the edge of the window a focused field may be before the board moves. */
const EDGE = 72;

/** A long message scrolls inside its own field. */
function isOverScrollable(target: EventTarget | null): boolean {
  const field = target instanceof Element ? target.closest('textarea') : null;
  return field !== null && field.scrollHeight > field.clientHeight + 1;
}

function rectOf(board: HTMLElement | null, id: string): Rect | undefined {
  const element = board?.querySelector<HTMLElement>(`[data-frame="${CSS.escape(id)}"]`);
  return element
    ? {
        x: element.offsetLeft,
        y: element.offsetTop,
        width: element.offsetWidth,
        height: element.offsetHeight,
      }
    : undefined;
}

/** How far to move so that `from` to `to` lies inside `size`, away from its edges. */
function toNudge(from: number, to: number, size: number): number {
  if (from < EDGE) return EDGE - from;
  return to > size - EDGE ? Math.max(size - EDGE - to, EDGE - from) : 0;
}

function flyToFrame(board: HTMLElement | null, camera: Camera, id: string, animated = true) {
  const rect = rectOf(board, id);
  if (rect) camera.focus(rect, animated);
}

/**
 * The canvas itself. The layout comes from CSS container queries, so the first paint is right
 * before any script runs; this component adds the camera: drag (with a fling), scroll to pan,
 * Ctrl or Cmd + scroll and the toolbar to zoom, arrow keys, the frames list and minimap, and
 * flying to a frame when keyboard focus enters it. On a narrow screen it does nothing and the
 * frames read top to bottom.
 */
export function CanvasStage({ frames, ownerName, isEditing, children }: StageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const camera = useCamera(viewportRef, boardRef);
  const prefersReducedMotion = useReducedMotion();

  const [isCanvas, setIsCanvas] = useState(false);
  const [rects, setRects] = useState<Record<string, Rect>>({});
  const [board, setBoard] = useState({ width: 0, height: 0 });
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(100);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hasMoved, setHasMoved] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const hasIntro = useRef(false);
  const introTimer = useRef(0);
  const drag = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    samples: { t: number; x: number; y: number }[];
  } | null>(null);

  // Canvas or list, from the width of the template's container.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setIsCanvas(entry.contentRect.width >= CANVAS_PX);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  // Where every frame sits on the board, kept current as text is edited.
  useEffect(() => {
    const boardElement = boardRef.current;
    const viewportElement = viewportRef.current;
    if (!isCanvas || !boardElement || !viewportElement) return;
    const measure = () => {
      const next: Record<string, Rect> = {};
      boardElement.querySelectorAll<HTMLElement>('[data-frame]').forEach((element) => {
        const id = element.dataset.frame;
        if (id)
          next[id] = {
            x: element.offsetLeft,
            y: element.offsetTop,
            width: element.offsetWidth,
            height: element.offsetHeight,
          };
      });
      setRects(next);
      setBoard({ width: boardElement.offsetWidth, height: boardElement.offsetHeight });
      setViewport({ width: viewportElement.clientWidth, height: viewportElement.clientHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(boardElement);
    observer.observe(viewportElement);
    return () => observer.disconnect();
  }, [isCanvas]);

  function flyTo(id: string) {
    window.clearTimeout(introTimer.current);
    flyToFrame(boardRef.current, camera, id);
  }

  // The opening: the whole board, then a glide in to the intro frame.
  useEffect(() => {
    if (!isCanvas || board.width === 0 || hasIntro.current) return;
    hasIntro.current = true;
    // A shared link to one project (`/name#work-checkout`) opens on its frame.
    const linked = isEditing ? null : readHash();
    const target = linked && rectOf(boardRef.current, linked) ? linked : 'intro';
    if (prefersReducedMotion) {
      flyToFrame(boardRef.current, camera, target, false);
      return;
    }
    camera.fit(false);
    introTimer.current = window.setTimeout(() => flyToFrame(boardRef.current, camera, target), 700);
  }, [isCanvas, isEditing, board.width, camera, prefersReducedMotion]);
  useEffect(() => () => window.clearTimeout(introTimer.current), []);

  // Scroll pans and Ctrl or Cmd + scroll zooms. Not passive, so the page itself does not scroll.
  useEffect(() => {
    const element = viewportRef.current;
    if (!isCanvas || !element) return;
    const handleWheel = (event: WheelEvent) => {
      if (event.target instanceof Element && event.target.closest('[data-no-pan]')) return;
      if (!event.ctrlKey && !event.metaKey && isOverScrollable(event.target)) return;
      event.preventDefault();
      window.clearTimeout(introTimer.current);
      const unit = event.deltaMode === 1 ? 16 : 1;
      if (event.ctrlKey || event.metaKey) {
        const bounds = element.getBoundingClientRect();
        camera.zoomBy(Math.exp(-event.deltaY * unit * 0.0018), {
          x: event.clientX - bounds.left,
          y: event.clientY - bounds.top,
        });
      } else {
        camera.panBy(-event.deltaX * unit, -event.deltaY * unit);
      }
      setHasMoved(true);
    };
    element.addEventListener('wheel', handleWheel, { passive: false });
    return () => element.removeEventListener('wheel', handleWheel);
  }, [isCanvas, camera]);

  useMotionValueEvent(camera.scale, 'change', (value) => {
    setZoom(Math.round(value * 100));
    findActive();
  });
  useMotionValueEvent(camera.x, 'change', findActive);
  useMotionValueEvent(camera.y, 'change', findActive);
  // The frame nearest the middle of the screen is the active one in the frames list.
  function findActive() {
    const view = camera.current();
    const centre = {
      x: (viewport.width / 2 - view.x) / view.scale,
      y: (viewport.height / 2 - view.y) / view.scale,
    };
    let best: string | null = null;
    let bestDistance = Infinity;
    for (const [id, rect] of Object.entries(rects)) {
      const distance = Math.hypot(rect.x + rect.width / 2 - centre.x, rect.y + rect.height / 2 - centre.y);
      if (distance < bestDistance) {
        best = id;
        bestDistance = distance;
      }
    }
    if (best !== activeId) setActiveId(best);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!isCanvas || event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest(OWN_POINTER)) return;
    window.clearTimeout(introTimer.current);
    camera.stop();
    event.currentTarget.setPointerCapture(event.pointerId);
    const view = camera.current();
    drag.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: view.x,
      originY: view.y,
      samples: [],
    };
    setIsDragging(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current) return;
    const next = camera.clamp({
      scale: camera.scale.get(),
      x: current.originX + event.clientX - current.startX,
      y: current.originY + event.clientY - current.startY,
    });
    camera.x.set(next.x);
    camera.y.set(next.y);
    current.samples = [
      ...current.samples.slice(-4),
      { t: event.timeStamp, x: event.clientX, y: event.clientY },
    ];
    setHasMoved(true);
  }

  function handlePointerUp() {
    const current = drag.current;
    drag.current = null;
    setIsDragging(false);
    const first = current?.samples[0];
    const last = current?.samples.at(-1);
    if (!first || !last || last.t - first.t <= 0 || last.t - first.t > 140) return;
    camera.glideFrom((last.x - first.x) / (last.t - first.t), (last.y - first.y) / (last.t - first.t));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!isCanvas || event.target !== event.currentTarget) return;
    const pans: Record<string, [number, number]> = {
      ArrowLeft: [200, 0],
      ArrowRight: [-200, 0],
      ArrowUp: [0, 200],
      ArrowDown: [0, -200],
    };
    const pan = pans[event.key];
    if (pan) camera.panBy(pan[0], pan[1], true);
    else if (event.key === '+' || event.key === '=') camera.zoomBy(1.25, undefined, true);
    else if (event.key === '-') camera.zoomBy(0.8, undefined, true);
    else if (event.key === '0') camera.fit();
    else if (event.key === '1') flyTo('intro');
    else return;
    event.preventDefault();
    setHasMoved(true);
  }

  // The board has no scroll bars, so a focused link or field that is out of sight is brought in.
  function handleFocus(event: FocusEvent<HTMLDivElement>) {
    const { target } = event;
    if (!isCanvas || !(target instanceof Element) || !target.matches(':focus-visible')) return;
    const frame = target.closest<HTMLElement>('[data-frame]');
    const id = frame?.dataset.frame;
    const rect = id ? rects[id] : undefined;
    if (!frame || !id || !rect) return;
    const view = event.currentTarget.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const across = toNudge(box.left - view.left, box.right - view.left, viewport.width);
    const down = toNudge(box.top - view.top, box.bottom - view.top, viewport.height);
    if (across === 0 && down === 0) return;
    // A frame that fits is shown whole. In a tall one, only as far as needed.
    if (rect.height * camera.scale.get() < viewport.height - EDGE) flyTo(id);
    else camera.panBy(across, down, true);
  }

  return (
    <div ref={rootRef}>
      <div
        ref={viewportRef}
        role="region"
        aria-label="Portfolio canvas. Drag or use the arrow keys to move, plus and minus to zoom."
        tabIndex={isCanvas ? 0 : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        className={`relative outline-none focus-visible:ring-2 focus-visible:ring-(--t-accent) focus-visible:ring-inset @3xl:touch-none @3xl:overflow-clip @3xl:overscroll-contain ${
          isEditing
            ? '@3xl:h-[78svh] @3xl:min-h-[560px]'
            : '@3xl:h-[calc(100svh-3.125rem)] @3xl:min-h-[560px]'
        } ${isDragging ? 'cursor-grabbing select-none' : '@3xl:cursor-grab'}`}
      >
        <motion.div
          ref={boardRef}
          style={
            isCanvas ? { x: camera.x, y: camera.y, scale: camera.scale, transformOrigin: '0 0' } : undefined
          }
          className={`relative flex flex-col gap-12 px-4 py-10 @3xl:absolute @3xl:top-0 @3xl:left-0 @3xl:w-max @3xl:flex-row @3xl:items-start @3xl:gap-28 @3xl:p-[240px] ${BOARD_DOTS}`}
        >
          {children}
          {isCanvas ? <GuestCursor name={ownerName} rects={rects} /> : null}
        </motion.div>

        {isCanvas ? (
          <>
            <TopBar
              ownerName={ownerName}
              zoom={zoom}
              onZoom={(factor) => camera.zoomBy(factor, undefined, true)}
              onFit={() => camera.fit()}
              onContact={rects.contact ? () => flyTo('contact') : null}
            />
            <Layers frames={frames} activeId={activeId} onSelect={(id) => flyTo(id)} />
            <Minimap
              rects={rects}
              board={board}
              viewport={viewport}
              camera={camera}
              activeId={activeId}
              onJump={(point) =>
                camera.moveTo({
                  scale: camera.scale.get(),
                  x: viewport.width / 2 - point.x * camera.scale.get(),
                  y: viewport.height / 2 - point.y * camera.scale.get(),
                })
              }
            />
            <Hint isVisible={!hasMoved && !isEditing} />
          </>
        ) : null}
      </div>
    </div>
  );
}
