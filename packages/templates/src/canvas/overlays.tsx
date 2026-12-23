'use client';

import NumberFlow from '@number-flow/react';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { type PointerEvent, useEffect } from 'react';

import { CHROME, MONO_LABEL } from './style';
import type { Camera, Rect } from './use-camera';

/**
 * The tool chrome floating over the canvas: a top bar with zoom, the frames list, the minimap
 * and a first-visit hint. All of it is `data-no-pan`, so pressing it never drags the board.
 */

const TOOL_BUTTON =
  'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm text-white/80 transition-colors outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-(--t-accent)';

type TopBarProps = {
  ownerName: string;
  zoom: number;
  onZoom: (factor: number) => void;
  onFit: () => void;
  onContact: (() => void) | null;
};

export function TopBar({ ownerName, zoom, onZoom, onFit, onContact }: TopBarProps) {
  return (
    <div
      data-no-pan
      className="pointer-events-none absolute inset-x-4 top-4 z-20 hidden items-start justify-between gap-4 @3xl:flex"
    >
      <p className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 text-sm ${CHROME}`}>
        <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-(--t-accent)" />
        <span className="font-medium text-white">{ownerName}</span>
        <span className="text-white/40">/ portfolio</span>
      </p>
      <div
        role="toolbar"
        aria-label="Zoom"
        className={`pointer-events-auto flex items-center gap-0.5 p-1 ${CHROME}`}
      >
        <button type="button" className={TOOL_BUTTON} aria-label="Zoom out" onClick={() => onZoom(0.8)}>
          &minus;
        </button>
        <span className="w-14 text-center font-mono text-xs tabular-nums" aria-live="polite">
          <NumberFlow value={zoom} suffix="%" />
        </span>
        <button type="button" className={TOOL_BUTTON} aria-label="Zoom in" onClick={() => onZoom(1.25)}>
          +
        </button>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-white/10" />
        <button type="button" className={TOOL_BUTTON} onClick={onFit}>
          See everything
        </button>
      </div>
      {onContact ? (
        <button
          type="button"
          onClick={onContact}
          className="pointer-events-auto rounded-2xl bg-(--t-accent) px-4 py-2 text-sm font-semibold text-(--t-on-accent) shadow-lg transition-transform outline-none hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white"
        >
          Get in touch
        </button>
      ) : (
        <span />
      )}
    </div>
  );
}

type LayersProps = {
  frames: { id: string; label: string }[];
  activeId: string | null;
  onSelect: (id: string) => void;
};

/** Every frame by name, like a design tool's layers panel. Picking one flies the camera to it. */
export function Layers({ frames, activeId, onSelect }: LayersProps) {
  return (
    <nav
      data-no-pan
      aria-label="Frames"
      className={`absolute top-20 left-4 z-20 hidden max-h-[calc(100%-7rem)] w-52 flex-col overflow-y-auto p-2 @3xl:flex ${CHROME}`}
    >
      <p className={`px-2 pt-1 pb-2 text-white/40 ${MONO_LABEL}`}>Frames</p>
      <ul>
        {frames.map((frame) => {
          const isActive = frame.id === activeId;
          return (
            <li key={frame.id}>
              <button
                type="button"
                aria-current={isActive || undefined}
                onClick={() => onSelect(frame.id)}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[0.8rem] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-(--t-accent) ${
                  isActive ? 'bg-white/12 text-white' : 'text-white/60 hover:bg-white/6 hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`font-mono ${isActive ? 'text-(--t-accent)' : 'text-white/30'}`}
                >
                  #
                </span>
                <span className="truncate">{frame.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

type MinimapProps = {
  rects: Record<string, Rect>;
  board: { width: number; height: number };
  viewport: { width: number; height: number };
  camera: Camera;
  activeId: string | null;
  /** A point on the board, in board pixels, to centre the camera on. */
  onJump: (point: { x: number; y: number }) => void;
};

const MINIMAP_WIDTH = 184;

/** The whole board in miniature, with the visible area outlined. Press anywhere to go there. */
export function Minimap({ rects, board, viewport, camera, activeId, onJump }: MinimapProps) {
  const ratio = board.width > 0 ? MINIMAP_WIDTH / board.width : 0;
  const ratioValue = useMotionValue(ratio);
  const viewportWidth = useMotionValue(viewport.width);
  const viewportHeight = useMotionValue(viewport.height);
  useEffect(() => {
    ratioValue.set(ratio);
    viewportWidth.set(viewport.width);
    viewportHeight.set(viewport.height);
  }, [ratio, viewport.width, viewport.height, ratioValue, viewportWidth, viewportHeight]);

  const left = useTransform(() => (-camera.x.get() / camera.scale.get()) * ratioValue.get());
  const top = useTransform(() => (-camera.y.get() / camera.scale.get()) * ratioValue.get());
  const width = useTransform(() => (viewportWidth.get() / camera.scale.get()) * ratioValue.get());
  const height = useTransform(() => (viewportHeight.get() / camera.scale.get()) * ratioValue.get());

  if (ratio === 0) return null;

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    onJump({ x: (event.clientX - bounds.left) / ratio, y: (event.clientY - bounds.top) / ratio });
  }

  return (
    <div
      data-no-pan
      aria-hidden="true"
      className={`absolute right-4 bottom-4 z-20 hidden p-2 @3xl:block ${CHROME}`}
    >
      <div
        onPointerDown={handlePointerDown}
        className="relative cursor-pointer overflow-hidden rounded-md bg-white/3"
        style={{ width: MINIMAP_WIDTH, height: board.height * ratio }}
      >
        {Object.entries(rects).map(([id, rect]) => (
          <span
            key={id}
            className={`absolute rounded-[2px] ${id === activeId ? 'bg-(--t-accent)' : 'bg-white/25'}`}
            style={{
              left: rect.x * ratio,
              top: rect.y * ratio,
              width: rect.width * ratio,
              height: rect.height * ratio,
            }}
          />
        ))}
        <motion.span
          style={{ left, top, width, height }}
          className="absolute rounded-[3px] border border-white/80"
        />
      </div>
    </div>
  );
}

/** How to move around, shown until the visitor first moves the board. */
export function Hint({ isVisible }: { isVisible: boolean }) {
  return (
    <motion.p
      data-no-pan
      initial={false}
      animate={{ opacity: isVisible ? 1 : 0, y: isVisible ? 0 : 8 }}
      className={`pointer-events-none absolute inset-x-0 bottom-4 z-20 mx-auto hidden w-fit px-4 py-2 text-xs text-white/70 @3xl:block ${CHROME}`}
    >
      Drag to move · Scroll to pan · Ctrl + scroll to zoom
    </motion.p>
  );
}
