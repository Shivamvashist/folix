'use client';

import { motion, type MotionValue, useTransform } from 'motion/react';
import type { PointerEvent } from 'react';

import { formatTime, rulerStep, type TimedClip, type TrackId, TRACKS } from './clips';
import { FAINT, LINE, MONO, PANEL } from './style';

/**
 * The edit, docked at the bottom of the screen: a ruler, one lane per track, and the playhead.
 * Clips are buttons (click to jump). The ruler and the playhead scrub: press and drag.
 */

const CLIP_STYLE: Record<TrackId, string> = {
  story: 'bg-[oklch(0.86_0.01_265)] text-[oklch(0.2_0.01_265)]',
  work: 'bg-(--t-accent) text-(--t-on-accent)',
  roles: 'bg-[color-mix(in_oklch,var(--t-accent)_34%,oklch(0.27_0.01_265))] text-white',
  skills: 'bg-[oklch(0.25_0.012_265)] text-(--t-accent-text)',
};

type TimelineProps = {
  clips: TimedClip[];
  total: number;
  time: MotionValue<number>;
  activeId: string | undefined;
  onJump: (id: string) => void;
  onScrub: (time: number) => void;
  className?: string;
};

export function Timeline({ clips, total, time, activeId, onJump, onScrub, className = '' }: TimelineProps) {
  const tracks = TRACKS.filter((track) => clips.some((clip) => clip.track === track.id));
  const step = rulerStep(total);
  const marks = Array.from({ length: Math.floor(total / step) + 1 }, (_, index) => index * step);
  const toPercent = (seconds: number) => `${(seconds / total) * 100}%`;

  function scrubFrom(event: PointerEvent<HTMLElement>) {
    const lane = event.currentTarget.closest<HTMLElement>('[data-lanes]');
    if (!lane) return;
    const bounds = lane.getBoundingClientRect();
    onScrub(((event.clientX - bounds.left) / bounds.width) * total);
  }

  const scrubHandlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      scrubFrom(event);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) scrubFrom(event);
    },
  };

  return (
    <div className={`border-t ${LINE} ${PANEL} px-4 pt-2 pb-3 @4xl:px-8 ${className}`}>
      <div className="flex">
        <div aria-hidden="true" className="w-10 shrink-0 @5xl:w-24">
          <div className="h-7" />
          {tracks.map((track) => (
            <div key={track.id} className={`flex h-10 items-center gap-2 ${MONO} ${FAINT}`}>
              <span className="text-white/80">{track.code}</span>
              <span className="hidden @5xl:inline">{track.label}</span>
            </div>
          ))}
        </div>

        <div data-lanes className="relative min-w-0 flex-1">
          <div
            {...scrubHandlers}
            aria-hidden="true"
            className={`relative h-7 cursor-ew-resize touch-none border-b select-none ${LINE}`}
            style={{
              backgroundImage: 'linear-gradient(to right, oklch(1 0 0 / 0.16) 1px, transparent 1px)',
              backgroundSize: `${(step / 5 / total) * 100}% 30%`,
              backgroundPosition: 'left bottom',
              backgroundRepeat: 'repeat-x',
            }}
          >
            {marks.map((mark) => (
              <span
                key={mark}
                style={{ left: toPercent(mark) }}
                className={`absolute top-1 border-l pl-1 font-console text-[0.62rem] tabular-nums ${LINE} ${FAINT}`}
              >
                {formatTime(mark)}
              </span>
            ))}
          </div>

          {tracks.map((track) => (
            <div key={track.id} className="relative h-10">
              {clips
                .filter((clip) => clip.track === track.id)
                .map((clip) => {
                  const isActive = clip.id === activeId;
                  return (
                    <button
                      key={clip.id}
                      type="button"
                      onClick={() => onJump(clip.id)}
                      aria-label={`${clip.kind}: ${clip.label}, at ${formatTime(clip.start)}`}
                      aria-current={isActive ? 'true' : undefined}
                      style={{
                        left: toPercent(clip.start),
                        width: `calc(${toPercent(clip.duration)} - 3px)`,
                      }}
                      className={`absolute inset-y-1 flex items-center gap-1.5 overflow-hidden rounded-md px-2 text-left text-[0.72rem] font-medium transition-[filter,box-shadow] outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white ${CLIP_STYLE[clip.track]} ${
                        isActive
                          ? 'shadow-[0_0_0_2px_white,0_6px_24px_-6px_var(--t-accent)]'
                          : 'brightness-[0.82]'
                      }`}
                    >
                      {clip.wave.length > 0 ? (
                        <Wave levels={clip.wave} />
                      ) : (
                        <span className="pointer-events-none absolute inset-0 bg-linear-to-b from-white/25 to-transparent" />
                      )}
                      <span className="relative truncate">{clip.label}</span>
                    </button>
                  );
                })}
            </div>
          ))}

          <Playhead key={total} time={time} total={total} handlers={scrubHandlers} />
        </div>
      </div>
    </div>
  );
}

/** The audio clip's waveform, mirrored around its middle like a real one. */
function Wave({ levels }: { levels: number[] }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${levels.length * 2} 2`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-1 inset-y-1.5 h-[calc(100%-0.75rem)] w-[calc(100%-0.5rem)] opacity-45"
    >
      {levels.map((level, index) => (
        <rect key={index} x={index * 2} y={1 - level} width={1.1} height={level * 2} fill="currentColor" />
      ))}
    </svg>
  );
}

type PlayheadProps = {
  time: MotionValue<number>;
  total: number;
  handlers: Record<'onPointerDown' | 'onPointerMove', (event: PointerEvent<HTMLElement>) => void>;
};

/** Keyed by the runtime, so a changed edit gets a fresh transform. */
function Playhead({ time, total, handlers }: PlayheadProps) {
  const left = useTransform(time, (value) => `${(value / total) * 100}%`);
  return (
    <motion.div
      style={{ left }}
      className="pointer-events-none absolute inset-y-0 z-10 -ml-px w-0.5 bg-white"
    >
      <div
        {...handlers}
        aria-hidden="true"
        className="pointer-events-auto absolute -top-0.5 left-1/2 h-4 w-3 -translate-x-1/2 cursor-ew-resize touch-none rounded-t-sm rounded-b-[5px] bg-white shadow-[0_0_0_3px_oklch(0.15_0.006_265)]"
      />
    </motion.div>
  );
}
