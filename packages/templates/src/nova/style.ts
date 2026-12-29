import type { MessageLook } from '../message/look';

/**
 * Nova's tokens: one night, starlight on it, and the owner's accent for the one star that stands
 * still. Everything that answers does the same thing: a point becomes a line.
 */

export const NIGHT = 'bg-[oklch(0.165_0.016_255)]';
export const INK = 'text-[oklch(0.945_0.012_85)]';
export const MUTED = 'text-[oklch(0.74_0.014_250)]';
export const LINE = 'border-[oklch(0.945_0.012_85/0.14)]';
export const TITLE = 'font-nova font-light tracking-[-0.02em]';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--t-accent)';

/** The dawn at the end of the page. */
export const DAWN_INK = 'text-[oklch(0.24_0.03_255)]';
export const DAWN_MUTED = 'text-[oklch(0.42_0.03_255)]';

const RUN =
  'relative after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100 motion-reduce:after:transition-none';

/** A line runs out under it, for words that point at the sky. */
export const RUNS = RUN;
/** A link: the same line, over a faint one that is always there. */
export const TRAIL_LINK = `${RUN} before:absolute before:inset-x-0 before:-bottom-0.5 before:h-px before:bg-current before:opacity-30 focus-visible:after:scale-x-100`;

/**
 * Night to morning in even steps. A gradient with few stops shows an edge at each of them, so the
 * colours in between are worked out here. Each: how far down, lightness, chroma, hue.
 */
const HOURS = [
  [0, 0.165, 0.016, 255],
  [0.18, 0.25, 0.032, 257],
  [0.34, 0.42, 0.04, 255],
  [0.47, 0.67, 0.03, 250],
  [0.61, 0.88, 0.01, 240],
  [1, 0.965, 0.012, 85],
] as const;

/** It takes `--dawn` to get light, however much there is to read below it. */
export function getDawn(): string {
  const stops = Array.from({ length: 25 }, (_, step) => {
    const at = step / 24;
    const after = Math.max(
      1,
      HOURS.findIndex(([hour]) => hour >= at),
    );
    const [from, to] = [HOURS[after - 1] ?? HOURS[0], HOURS[after] ?? HOURS[0]];
    const [before, beyond] = [HOURS[after - 2] ?? from, HOURS[after + 1] ?? to];
    const share = (at - from[0]) / (to[0] - from[0]);
    /** A smooth curve through all the hours, not straight lines between them. */
    const curve = (key: 1 | 2) =>
      0.5 *
      (2 * from[key] +
        (to[key] - before[key]) * share +
        (2 * before[key] - 5 * from[key] + 4 * to[key] - beyond[key]) * share ** 2 +
        (3 * from[key] - before[key] - 3 * to[key] + beyond[key]) * share ** 3);
    const hue = to[3] < 200 ? (share < 0.45 ? from[3] : to[3]) : from[3] + (to[3] - from[3]) * share;
    // Grey for a moment where the hue changes from blue to warm.
    const chroma = to[3] < 200 ? Math.abs(share - 0.45) * 0.022 : curve(2);
    const alpha = Math.min(1, at * 9);
    return `oklch(${curve(1).toFixed(3)} ${Math.max(0, chroma).toFixed(3)} ${hue.toFixed(0)} / ${alpha.toFixed(2)}) calc(var(--dawn) * ${at.toFixed(3)})`;
  });
  return `linear-gradient(to bottom in oklab, ${stops.join(', ')})`;
}

/** A small, repeatable random sequence, so the sky is the same every time it is drawn. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** The message box: one line at first light. */
export const MESSAGE_LOOK: MessageLook = {
  label: 'mb-3 block text-[1.0625rem]',
  frame: 'border-b border-current/50 pb-6 transition-colors duration-200 focus-within:border-current',
  message: `min-h-20 text-[clamp(1.25rem,2.6cqi,1.75rem)] leading-snug placeholder:text-current/70 ${TITLE}`,
  small: 'text-sm',
  row: 'mt-6 max-w-sm',
  send: 'rounded-full',
};
