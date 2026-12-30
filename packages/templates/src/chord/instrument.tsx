'use client';

import { useReducedMotion } from 'motion/react';
import {
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';

import { InstrumentContext, type Instrument as Shared } from './instrument-context';
import { Sound } from './sound';
import { SoundSwitch } from './sound-switch';
import { getCrossed, Strings } from './strings';
import { FLOOD } from './style';
import { getPlace, toCareer, type Tuning } from './tuning';

type InstrumentProps = {
  tuning: Tuning;
  /** The editor: the strings are there and make no sound. */
  isStill: boolean;
  style: CSSProperties;
  children: ReactNode;
};

/** Seconds between the strings of a chord, between two strikes, and after the last one. */
const STRUM = 0.055;
const BEAT = 0.36;
const REST = 0.5;
/** How near a tap has to be to a string, in pixels. */
const REACH = 22;
/** The pointer speed that plucks as hard as it goes, in pixels for each millisecond. */
const HARD = 2.4;

/**
 * The page as an instrument. Strings run from the top of the window to the bottom, behind everything
 * that is written, and ring when something crosses them. It is silent until a visitor asks for sound,
 * by the switch or by playing something.
 */
export function Instrument({ tuning, isStill, style, children }: InstrumentProps) {
  const { strings, tunes } = tuning;
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const soundRef = useRef<Sound | null>(null);
  const timers = useRef<number[]>([]);
  const last = useRef<{ x: number; time: number } | null>(null);
  const listeners = useRef(new Set<(place: number) => void>());
  const isCalm = useReducedMotion() === true;
  const [isLoud, setIsLoud] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const [isCareer, setIsCareer] = useState(false);

  const key = JSON.stringify(strings);
  const model = useMemo(() => new Strings(JSON.parse(key) as typeof strings), [key]);
  const wakeRef = useRef<(() => void) | null>(null);

  // Draws the strings, and keeps drawing only while one of them moves.
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const look = getComputedStyle(canvas);
    const colours = { core: look.getPropertyValue('--bare'), edge: look.getPropertyValue('--black') };
    let frame = 0;
    let before = 0;
    let size = { width: 0, height: 0 };
    const draw = () => model.draw(context, size.width, size.height, colours);
    const step = (now: number) => {
      const isMoving = model.step(Math.min(0.05, (now - before) / 1000));
      before = now;
      draw();
      frame = isMoving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (frame !== 0) return;
      before = performance.now();
      frame = requestAnimationFrame(step);
    };
    wakeRef.current = wake;
    const observer = new ResizeObserver(() => {
      size = { width: canvas.clientWidth, height: canvas.clientHeight };
      const sharp = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(size.width * sharp);
      canvas.height = Math.round(size.height * sharp);
      context.setTransform(sharp, 0, 0, sharp, 0, 0);
      draw();
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      wakeRef.current = null;
    };
  }, [model]);

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      soundRef.current?.dispose();
    },
    [],
  );

  // Nobody wants a tab they cannot see to go on playing.
  const hide = useEffectEvent(() => {
    if (document.hidden) stop();
  });
  useEffect(() => {
    const listen = () => hide();
    document.addEventListener('visibilitychange', listen);
    return () => document.removeEventListener('visibilitychange', listen);
  }, []);

  function pluck(index: number, force = 0.6, at = 0.5) {
    const place = getPlace(index, strings.length);
    if (!isCalm) {
      model.pluck(index, at, force);
      listeners.current.forEach((listener) => listener(place));
    }
    soundRef.current?.pluck(index, place, force);
    wakeRef.current?.();
  }

  function startSound() {
    soundRef.current ??= new Sound();
    if (soundRef.current.start()) setIsLoud(true);
  }

  function stopSound() {
    stop();
    soundRef.current?.dispose();
    soundRef.current = null;
    setIsLoud(false);
  }

  function stop() {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    model.light([]);
    wakeRef.current?.();
    setPlaying(null);
    setIsCareer(false);
  }

  function play(id: string | null) {
    const wasPlaying = id === null ? isCareer : playing === id && !isCareer;
    stop();
    if (wasPlaying) return;
    startSound();
    const list = id === null ? toCareer(tunes) : tunes.filter((tune) => tune.id === id);
    setIsCareer(id === null);
    let time = 0;
    const later = (run: () => void) => timers.current.push(window.setTimeout(run, time * 1000));
    for (const tune of list) {
      later(() => {
        setPlaying(tune.id);
        model.light(tune.chord);
      });
      for (let beat = 0; beat < tune.beats; beat++) {
        const from = time;
        // Down across the strings, then up again.
        const chord = beat % 2 === 0 ? tune.chord : [...tune.chord].reverse();
        chord.forEach((index, order) => {
          time = from + order * STRUM;
          later(() => pluck(index, beat === 0 ? 0.8 : 0.55));
        });
        time = from + BEAT;
      }
      time += REST;
    }
    later(stop);
  }

  /** Where a pointer is on the strings, or null over a sheet that covers them. */
  function toPlace(event: PointerEvent<HTMLElement>) {
    const box = rootRef.current?.getBoundingClientRect();
    if (!box || isStill || (event.target as Element).closest('[data-sheet], button, a')) return null;
    return {
      x: (event.clientX - box.left) / box.width,
      at: event.clientY / window.innerHeight,
      wide: box.width,
    };
  }

  function move(event: PointerEvent<HTMLElement>) {
    const place = toPlace(event);
    if (!place) {
      last.current = null;
      return;
    }
    const from = last.current;
    last.current = { x: place.x, time: event.timeStamp };
    if (!from) return;
    const speed = (Math.abs(place.x - from.x) * place.wide) / Math.max(1, event.timeStamp - from.time);
    for (const index of getCrossed(from.x, place.x, strings.length)) {
      pluck(index, Math.min(1, 0.15 + speed / HARD), place.at);
    }
  }

  function press(event: PointerEvent<HTMLElement>) {
    const place = toPlace(event);
    if (!place) return;
    last.current = { x: place.x, time: event.timeStamp };
    const index = Math.min(strings.length - 1, Math.floor(place.x * strings.length));
    if (Math.abs(getPlace(index, strings.length) - place.x) * place.wide <= REACH)
      pluck(index, 0.8, place.at);
  }

  const shared: Shared = {
    strings,
    tunes,
    isStill,
    playing,
    isCareer,
    play,
    pluck: (index) => {
      startSound();
      pluck(index, 0.85);
    },
    listen: (listener) => {
      listeners.current.add(listener);
      return () => listeners.current.delete(listener);
    },
  };

  return (
    <InstrumentContext value={shared}>
      <div
        ref={rootRef}
        data-page=""
        style={style}
        onPointerMove={move}
        onPointerDown={press}
        onPointerLeave={() => (last.current = null)}
        className={`relative min-h-full touch-pan-y overflow-x-clip font-sans wrap-break-word antialiased selection:bg-(--black) selection:text-(--t-accent) ${FLOOD}`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <canvas
            ref={canvasRef}
            className="sticky top-[var(--page-top,0px)] block h-[calc(100svh-var(--page-top,0px))] max-h-full w-full"
          />
        </div>
        {children}
        {isStill ? null : (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-end">
            <SoundSwitch
              isLoud={isLoud}
              now={tunes.find(({ id }) => id === playing) ?? null}
              onChange={(next) => (next ? startSound() : stopSound())}
            />
          </div>
        )}
      </div>
    </InstrumentContext>
  );
}
