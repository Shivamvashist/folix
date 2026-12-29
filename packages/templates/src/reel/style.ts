import type { MessageLook } from '../message/look';

/** Reel's tokens: an editing suite at night. Graphite panels, mono labels, wide display type. */

export const SURFACE = 'bg-[oklch(0.15_0.006_265)] text-[oklch(0.96_0.004_265)]';
export const PANEL = 'bg-[oklch(0.19_0.007_265)]';
export const SCREEN = 'bg-[oklch(0.115_0.005_265)]';
export const LINE = 'border-[oklch(1_0_0/0.09)]';
export const MUTED = 'text-[oklch(0.74_0.012_265)]';
export const FAINT = 'text-[oklch(0.61_0.012_265)]';
export const MONO = 'font-console text-[0.68rem] tracking-[0.14em] uppercase';
/** Expanded, heavy titles, like the credits at the start of a film. */
export const DISPLAY = 'font-reel font-extrabold [font-stretch:125%] tracking-[-0.03em]';
export const TITLE = `${DISPLAY} text-[clamp(2rem,5.2cqi,4.25rem)] leading-[0.98] text-balance`;

/** The message box, as one more panel of the suite. */
export const MESSAGE_LOOK: MessageLook = {
  label: `${MONO} ${MUTED} mb-3 block`,
  frame:
    'rounded-xl border border-white/35 bg-[oklch(0.19_0.007_265)] p-4 transition-colors duration-200 focus-within:border-(--t-accent)',
  message: 'min-h-14 px-1 text-lg leading-snug caret-(--t-accent) placeholder:text-current/60',
  field: 'border-b border-current/45 text-base focus:border-(--t-accent) aria-invalid:border-current',
  small: `text-sm ${MUTED}`,
  send: 'rounded-full',
};
