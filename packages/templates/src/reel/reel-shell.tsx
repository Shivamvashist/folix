'use client';

import NumberFlow from '@number-flow/react';
import { useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';

import { isPageKey, readHash } from '../page';
import { useIsWide } from '../use-is-wide';
import { formatTime, type TimedClip, TRACKS } from './clips';
import { Timeline } from './timeline';
import { usePlayback } from './use-playback';
import { Viewer } from './viewer';
import { FAINT, LINE, MONO } from './style';

/** Container width at which Reel becomes an editing suite (matches `@4xl`, 56rem). */
const WIDE_PX = 896;

type ReelShellProps = {
  clips: TimedClip[];
  total: number;
  /** Name and role, rendered by the template so they stay editable. */
  owner: ReactNode;
  availability: ReactNode;
  /** Add buttons, in the editor only. */
  extras: ReactNode;
  isEditing: boolean;
};

export function ReelShell({ clips, total, owner, availability, extras, isEditing }: ReelShellProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const isWide = useIsWide(rootRef, WIDE_PX);
  const prefersReducedMotion = useReducedMotion();
  const playback = usePlayback(clips, total);
  const { active, time, second, isPlaying } = playback;
  // The first paint shows the title card as it is; cuts animate once the visitor starts.
  const [hasStarted, setStarted] = useState(false);
  const activeId = active?.id;
  const clipIds = clips.map((clip) => clip.id).join(' ');

  function start<T extends unknown[]>(action: (...args: T) => void) {
    return (...args: T) => {
      setStarted(true);
      action(...args);
    };
  }
  const jump = start(playback.jumpTo);
  const scrub = start((value: number) => playback.seekTo(value));
  const toggle = start(playback.toggle);
  // The strip is a list of anchors: the browser scrolls, the playhead just follows.
  const pick = start((id: string) => playback.jumpTo(id, false));

  // A shared link to one clip (`/name#work-checkout`) opens on it.
  useEffect(() => {
    if (isEditing) return;
    const id = readHash();
    const section = id ? rootRef.current?.querySelector(`[data-clip="${CSS.escape(id)}"]`) : null;
    const startAt = Number(section?.getAttribute('data-start'));
    if (section && Number.isFinite(startAt)) time.set(startAt + 0.01);
  }, [isEditing, time, clipIds]);

  useEffect(() => {
    if (isEditing || !hasStarted || !activeId || !isWide) return;
    window.history.replaceState(null, '', `#${activeId}`);
  }, [isEditing, hasStarted, activeId, isWide]);

  // Each cut starts at the top of the new clip, even after scrolling down a long one.
  useEffect(() => {
    const screen = screenRef.current;
    if (!isWide || !activeId || !screen) return;
    screen.scrollTo({ top: 0 });
    // What had the focus went off with the old clip.
    const focused = document.activeElement;
    if (focused?.closest('[data-clip]') && screen.contains(focused) && !focused.checkVisibility())
      screen.focus({ preventScroll: true });
  }, [isWide, activeId]);

  // Narrow screens: scrolling is the playhead.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || isWide) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const startAt = Number(entry.target.getAttribute('data-start'));
          if (entry.isIntersecting && Number.isFinite(startAt)) time.set(startAt + 0.01);
        }
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    root.querySelectorAll('[data-clip]').forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [isWide, time, clipIds]);

  // Editing-suite keys: Space or K plays, J and L (or the arrows) step, Home rewinds.
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (!isPageKey(event, rootRef.current)) return;
    const target = event.target instanceof Element ? event.target : null;
    const key = event.key.toLowerCase();
    if ((key === ' ' && !target?.closest('button, a')) || key === 'k') toggle();
    else if (key === 'arrowright' || key === 'l') start(playback.step)(1);
    else if (key === 'arrowleft' || key === 'j') start(playback.step)(-1);
    else if (key === 'home') scrub(0);
    else return;
    event.preventDefault();
  });
  useEffect(() => {
    if (isEditing || !isWide) return;
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [isEditing, isWide]);

  const isAtEnd = !isPlaying && second >= Math.floor(total);

  return (
    <div
      ref={rootRef}
      className={`flex min-h-full flex-1 flex-col @4xl:min-h-[640px] ${
        isEditing ? '@4xl:h-[86svh]' : '@4xl:h-[calc(100svh-3.125rem)]'
      }`}
    >
      <header
        className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b px-5 py-4 @4xl:px-8 ${LINE}`}
      >
        {owner}
        <p className="flex items-center gap-5">
          <span className="font-console text-sm tabular-nums" aria-label={`At ${formatTime(second)}`}>
            <NumberFlow value={Math.floor(second / 60)} format={{ minimumIntegerDigits: 2 }} />:
            <NumberFlow value={second % 60} format={{ minimumIntegerDigits: 2 }} />
            <span className={FAINT}> / {formatTime(total)}</span>
          </span>
          {availability ? (
            <span className="flex items-center gap-2 text-sm">
              <span aria-hidden="true" className="relative flex size-2">
                <span className="absolute inset-0 animate-ping rounded-full bg-(--t-accent) opacity-60 motion-reduce:hidden" />
                <span className="relative size-2 rounded-full bg-(--t-accent)" />
              </span>
              {availability}
            </span>
          ) : null}
          {!isEditing ? (
            <button
              type="button"
              onClick={toggle}
              className="hidden h-10 items-center gap-2 rounded-full bg-white pr-4 pl-3 text-sm font-semibold text-[oklch(0.15_0.006_265)] transition-transform outline-none hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-(--t-accent) active:scale-95 @4xl:inline-flex"
            >
              <PlayIcon isPlaying={isPlaying} />
              {isPlaying ? 'Pause' : isAtEnd ? 'Replay' : 'Play'}
              <kbd className={`ml-1 rounded border px-1 ${MONO} text-[0.6rem] opacity-60`}>Space</kbd>
            </button>
          ) : null}
        </p>
      </header>

      <MiniStrip clips={clips} total={total} activeId={activeId} onPick={pick} />

      <div className="flex-1 @4xl:min-h-0 @4xl:px-8 @4xl:py-5">
        <Viewer
          ref={screenRef}
          clips={clips}
          active={active}
          time={time}
          total={total}
          onEnter={playback.pause}
          animateCuts={isWide && hasStarted && !prefersReducedMotion}
        >
          {extras}
        </Viewer>
      </div>

      <Timeline
        clips={clips}
        total={total}
        time={time}
        activeId={activeId}
        onJump={jump}
        onScrub={scrub}
        className="relative z-20 hidden shrink-0 @4xl:block"
      />
      <p className="sr-only" aria-live="polite">
        {hasStarted && active ? `${active.kind}: ${active.label}` : ''}
      </p>
    </div>
  );
}

function PlayIcon({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current">
      {isPlaying ? (
        <path d="M4 3h3v10H4zM9 3h3v10H9z" />
      ) : (
        <path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" />
      )}
    </svg>
  );
}

type MiniStripProps = {
  clips: TimedClip[];
  total: number;
  activeId: string | undefined;
  onPick: (id: string) => void;
};

/** Narrow screens: the edit as a strip pinned to the top, lit up where you are reading. */
function MiniStrip({ clips, total, activeId, onPick }: MiniStripProps) {
  const active = clips.find((clip) => clip.id === activeId);
  return (
    <nav
      aria-label="Clips"
      className={`sticky top-(--page-top,0px) z-20 border-b bg-[oklch(0.15_0.006_265/0.9)] px-5 py-3 backdrop-blur @4xl:hidden ${LINE}`}
    >
      <p className={`flex justify-between gap-4 ${MONO} ${FAINT}`}>
        <span className="truncate text-white/85">
          {active ? (active.kind === active.label ? active.label : `${active.kind} · ${active.label}`) : ''}
        </span>
        <span className="shrink-0 tabular-nums">{formatTime(total)}</span>
      </p>
      <ol className="mt-2 flex gap-0.5">
        {clips.map((clip) => (
          <li key={clip.id} style={{ flexGrow: clip.duration }} className="min-w-1.5 basis-0">
            <a
              href={`#${clip.id}`}
              onClick={() => onPick(clip.id)}
              aria-label={`${clip.kind}: ${clip.label}`}
              aria-current={clip.id === activeId ? 'true' : undefined}
              className={`block h-1.5 rounded-full transition-colors ${
                clip.id === activeId
                  ? 'bg-(--t-accent)'
                  : clip.track === TRACKS[1]?.id
                    ? 'bg-(--t-accent)/35'
                    : 'bg-white/20'
              }`}
            />
          </li>
        ))}
      </ol>
    </nav>
  );
}
