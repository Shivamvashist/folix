/**
 * Nova's tokens: deep space blue, glass panels, cold hairlines and HUD labels. The owner's
 * accent is the signal colour: the radar sweep, blips, glows and the transmit button.
 */

export const SPACE = 'bg-[oklch(0.135_0.022_265)] text-[oklch(0.94_0.012_230)]';
export const GLASS = 'bg-[oklch(0.18_0.028_262/0.62)]';
export const LINE = 'border-[oklch(0.82_0.05_230/0.14)]';
export const LINE_STROKE = 'oklch(0.82 0.05 230 / 0.16)';
export const MUTED = 'text-[oklch(0.76_0.022_240)]';
export const FAINT = 'text-[oklch(0.6_0.024_250)]';
export const HUD = 'font-mono text-[0.64rem] tracking-[0.22em] uppercase';
export const DISPLAY = 'font-nova';
/** Accent text that glows faintly, like a lit display. */
export const GLOW =
  'text-(--t-accent-text) [text-shadow:0_0_16px_color-mix(in_oklch,var(--t-accent)_55%,transparent)]';
export const EASE = [0.22, 1, 0.36, 1] as const;

/** `M-01`, `R-02`: short codes for missions and roles. */
export function toCode(prefix: string, index: number): string {
  return `${prefix}-${String(index + 1).padStart(2, '0')}`;
}

/** A small, repeatable random sequence, so the star field is the same on server and browser. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
