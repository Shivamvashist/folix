'use client';

import { motion, type MotionValue, useTransform } from 'motion/react';
import type { ReactNode, Ref } from 'react';

import { formatTime, type TimedClip, TRACKS } from './clips';
import { FAINT, LINE, MONO, SCREEN } from './style';

/**
 * The monitor. On a wide screen it shows the clip under the playhead, framed like a viewfinder,
 * and cuts between clips with a wipe. On a narrow one it is the whole edit as a list, every clip
 * open, which is also what is in the page for search engines.
 */

const CUT_EASE = [0.65, 0, 0.35, 1] as const;

function trackOf(clip: TimedClip) {
  return TRACKS.find((track) => track.id === clip.track);
}

type ViewerProps = {
  clips: TimedClip[];
  active: TimedClip | undefined;
  time: MotionValue<number>;
  total: number;
  /** Wipe between clips. Off for the first paint, narrow screens and reduced motion. */
  animateCuts: boolean;
  /** The scrolling area inside the frame, so a cut can return to its top. */
  ref?: Ref<HTMLDivElement>;
  /** Shown after the clips (the editor's add buttons). */
  children?: ReactNode;
};

export function Viewer({ clips, active, time, total, animateCuts, ref, children }: ViewerProps) {
  return (
    <div className={`relative overflow-hidden @4xl:h-full @4xl:rounded-2xl @4xl:border ${LINE} ${SCREEN}`}>
      <Corners />
      {active ? (
        <>
          <p
            className={`absolute inset-x-0 top-0 z-10 hidden justify-between gap-6 bg-linear-to-b from-[oklch(0.115_0.005_265)] from-55% to-transparent px-14 pt-6 pb-8 @4xl:flex ${MONO} ${FAINT}`}
          >
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-(--t-accent)" />
              <span className="text-white/85">{trackOf(active)?.code}</span>
              <span>{active.kind}</span>
            </span>
            <span className="tabular-nums">
              In {formatTime(active.start)} &nbsp; Out {formatTime(active.start + active.duration)}
            </span>
          </p>
          <ClipProgress key={`${active.id}-${total}`} clip={active} time={time} />
        </>
      ) : null}

      <div
        ref={ref}
        tabIndex={-1}
        className="outline-none @4xl:h-full @4xl:overflow-y-auto @4xl:overscroll-contain @4xl:[scrollbar-color:oklch(1_0_0/0.18)_transparent] @4xl:[scrollbar-width:thin]"
      >
        {clips.map((clip) => {
          const isActive = clip.id === active?.id;
          return (
            <section
              key={clip.id}
              id={clip.id}
              data-clip={clip.id}
              data-start={clip.start}
              aria-label={`${clip.kind}: ${clip.label}`}
              className={`scroll-mt-20 border-b px-5 py-12 last:border-b-0 @4xl:border-0 @4xl:px-14 @4xl:pt-20 @4xl:pb-14 ${LINE} ${
                isActive ? '' : '@4xl:hidden'
              }`}
            >
              <p className={`mb-6 flex gap-3 @4xl:hidden ${MONO} ${FAINT}`}>
                <span className="text-(--t-accent-text)">{trackOf(clip)?.code}</span>
                <span>{clip.kind}</span>
                <span className="ml-auto tabular-nums">{formatTime(clip.start)}</span>
              </p>
              <motion.div
                key={isActive ? 'active' : 'idle'}
                initial={
                  isActive && animateCuts ? { clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.35 } : false
                }
                animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, transitionEnd: { clipPath: 'none' } }}
                transition={{ duration: 0.62, ease: CUT_EASE }}
              >
                {clip.panel}
              </motion.div>
            </section>
          );
        })}
        {children}
      </div>

      {animateCuts && active ? (
        <motion.div
          key={active.id}
          aria-hidden="true"
          initial={{ top: '0%', opacity: 1 }}
          animate={{ top: '100%', opacity: 0 }}
          transition={{ duration: 0.62, ease: CUT_EASE }}
          className="pointer-events-none absolute inset-x-0 z-20 hidden h-px bg-(--t-accent) shadow-[0_0_18px_3px_var(--t-accent)] @4xl:block"
        />
      ) : null}
    </div>
  );
}

/** How far the playhead is through the clip on screen. */
function ClipProgress({ clip, time }: { clip: TimedClip; time: MotionValue<number> }) {
  const scaleX = useTransform(time, (value) =>
    Math.min(1, Math.max(0, (value - clip.start) / clip.duration)),
  );
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="absolute inset-x-0 top-0 z-20 hidden h-0.5 origin-left bg-(--t-accent) @4xl:block"
    />
  );
}

/** Viewfinder corner marks. */
function Corners() {
  const corner = 'absolute size-5 border-white/30';
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-4 hidden @4xl:block">
      <span className={`${corner} top-0 left-0 rounded-tl-md border-t-2 border-l-2`} />
      <span className={`${corner} top-0 right-0 rounded-tr-md border-t-2 border-r-2`} />
      <span className={`${corner} bottom-0 left-0 rounded-bl-md border-b-2 border-l-2`} />
      <span className={`${corner} right-0 bottom-0 rounded-br-md border-r-2 border-b-2`} />
    </div>
  );
}
