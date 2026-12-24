'use client';

import {
  motion,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  type ComponentProps,
  createContext,
  type CSSProperties,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react';

import { FOCUS, LIGHT_VARIABLES, MUTED } from './style';

/** The sun rises and sets at these hours, whatever the season. */
const SUNRISE = 6;
const SUNSET = 20;
/** Where the server draws it, before the visitor's own clock is known. */
const FIRST_HOUR = 10;

const toDay = (hour: number) => (hour - SUNRISE) / (SUNSET - SUNRISE);
const round = (value: number) => Math.round(value * 1000) / 1000;

type Sun = { hour: number; setHour: (hour: number) => void; day: MotionValue<number> };
const SunContext = createContext<Sun | null>(null);

/** The wall at a moment of the day: rosy early, chalk at noon, warm at dusk. Always light. */
function toWall(day: number): string {
  const low = Math.abs(1 - 2 * day);
  const isEvening = day > 0.5;
  const lightness = round(0.955 - 0.035 * low * low * (isEvening ? 1 : 0.5));
  const chroma = round(0.008 + low * low * (isEvening ? 0.022 : 0.006));
  const hue = round(isEvening ? 85 - 30 * low : 85 - 45 * low);
  return `oklch(${lightness} ${chroma} ${hue})`;
}

type SunlightProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Keeps the sun where it is, for the editor. */
  isStill?: boolean;
};

/**
 * The room. One sun lights everything inside: it sets the wall colour and the direction and
 * length of every shadow, as CSS variables. It starts at the visitor's own time of day.
 */
export function Sunlight({ children, className, style, isStill = false }: SunlightProps) {
  const shouldReduceMotion = useReducedMotion();
  const [hour, setHour] = useState(FIRST_HOUR);
  const target = useMotionValue(toDay(FIRST_HOUR));
  const day = useSpring(target, { stiffness: 70, damping: 20 });

  useEffect(() => {
    if (isStill) return;
    const frame = requestAnimationFrame(() => {
      const now = new Date();
      const local = now.getHours() + Math.floor(now.getMinutes() / 15) / 4;
      // Never quite at the horizon, where shadows would run off the page.
      setHour(Math.min(SUNSET - 1, Math.max(SUNRISE + 1, local)));
    });
    return () => cancelAnimationFrame(frame);
  }, [isStill]);

  useEffect(() => {
    target.set(toDay(hour));
    if (shouldReduceMotion) day.jump(toDay(hour));
  }, [day, hour, shouldReduceMotion, target]);

  const side = useTransform(day, (at) => round(1 - 2 * at));
  const length = useTransform(day, (at) => round(0.6 + 0.8 * Math.abs(1 - 2 * at)));
  const wall = useTransform(day, toWall);
  const light = { ...style, '--lx': side, '--ly': length, '--wall': wall, ...LIGHT_VARIABLES };

  return (
    <SunContext value={{ hour, setHour, day }}>
      <motion.div className={className} style={light as ComponentProps<typeof motion.div>['style']}>
        {children}
      </motion.div>
    </SunContext>
  );
}

const toAngle = (day: number) => Math.PI * (1 - day);
const toClock = (hour: number) =>
  `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`;

/**
 * The sun on its arc, dragged from morning to evening. A native range input lies over the
 * drawing, so touch, keyboard and screen readers work as they do for any slider.
 */
export function SunArc() {
  const sun = useContext(SunContext);
  const still = useMotionValue(toDay(FIRST_HOUR));
  const day = sun?.day ?? still;
  const cx = useTransform(day, (at) => round(70 + 56 * Math.cos(toAngle(at))));
  const cy = useTransform(day, (at) => round(48 - 38 * Math.sin(toAngle(at))));
  if (!sun) return null;

  return (
    <label className="group/sun relative flex w-fit items-end gap-3" title="Move the sun">
      <span className={`pb-0.5 text-xs tabular-nums ${MUTED}`} aria-hidden="true">
        {toClock(sun.hour)}
      </span>
      <span className="sr-only">Time of day: move the sun to change the light</span>
      <svg aria-hidden="true" viewBox="0 0 140 58" className="h-14 w-34 overflow-visible">
        <path
          d="M14 48 A56 38 0 0 1 126 48"
          fill="none"
          stroke="oklch(0.27 0.025 50 / 0.28)"
          strokeWidth="1.5"
          strokeDasharray="1 6"
          strokeLinecap="round"
        />
        <path d="M4 48 H136" stroke="oklch(0.27 0.025 50 / 0.2)" strokeWidth="1.5" strokeLinecap="round" />
        <motion.circle
          cx={cx}
          cy={cy}
          r="15"
          fill="oklch(0.85 0.14 80 / 0.25)"
          className="origin-center transition-[r] duration-300 group-hover/sun:[r:19px]"
        />
        <motion.circle cx={cx} cy={cy} r="8.5" fill="oklch(0.83 0.15 76)" />
      </svg>
      <input
        type="range"
        min={SUNRISE}
        max={SUNSET}
        step={0.25}
        value={sun.hour}
        onChange={(event) => sun.setHour(Number(event.target.value))}
        aria-valuetext={toClock(sun.hour)}
        className={`absolute inset-y-0 right-0 h-full w-34 cursor-grab touch-pan-y appearance-none rounded-xl bg-transparent active:cursor-grabbing [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:size-10 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:opacity-0 ${FOCUS}`}
      />
    </label>
  );
}
