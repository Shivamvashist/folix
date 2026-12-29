import type { MessageLook } from '../message/look';

/**
 * Canvas's fixed palette: a dark working surface with a dot grid, light frames floating on
 * it, and glassy tool chrome. The owner's accent marks selection, stickies and the cursor.
 */
export const SURFACE = 'bg-[oklch(0.165_0.006_270)] text-white';
export const BOARD_DOTS =
  'bg-[oklch(0.19_0.006_270)] bg-[radial-gradient(oklch(1_0_0/0.11)_1px,transparent_1.2px)] bg-size-[26px_26px]';
export const FRAME_PAPER = 'bg-[oklch(0.985_0.003_95)] text-[oklch(0.18_0.01_270)]';
export const INK_MUTED = 'text-[oklch(0.5_0.01_270)]';
export const INK_LINE = 'border-[oklch(0.18_0.01_270)]/10';
export const MONO_LABEL = 'font-mono text-[0.68rem] tracking-[0.12em] uppercase';
/** Floating tool chrome: toolbars, layers, minimap. */
export const CHROME =
  'rounded-2xl bg-[oklch(0.23_0.006_270)]/85 text-white/85 ring-1 ring-white/10 shadow-[0_20px_50px_-20px_oklch(0_0_0/0.7)] backdrop-blur-md';

/** The message box, as a card in the contact frame. */
export const MESSAGE_LOOK: MessageLook = {
  label: 'mb-3 block text-lg font-semibold tracking-tight',
  frame:
    'rounded-2xl border border-current/45 bg-white p-4 transition-colors duration-200 focus-within:border-current',
  message: 'min-h-18 px-1 text-lg leading-snug placeholder:text-current/60',
  row: 'mt-4',
  send: 'rounded-xl',
};
