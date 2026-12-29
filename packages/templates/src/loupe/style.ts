import type { MessageLook } from '../message/look';

/**
 * Loupe's tokens: a light table, blue-black film, and the owner's accent as the strip across the
 * top. The page colours are variables because visitors can switch the lamp off (lamp.tsx).
 */

/** Values for the lamp on and off. With it off the page goes dark and the film dims a little. */
export const LAMP_ON = {
  '--table': 'oklch(0.978 0.004 240)',
  '--ink': 'oklch(0.25 0.04 262)',
  '--muted': 'oklch(0.46 0.03 262)',
  '--rule': 'oklch(0.25 0.04 262 / 0.16)',
  '--mark': 'var(--t-accent-text)',
  '--glow': '0 0 90px 30px oklch(1 0 0)',
  '--light': 'oklch(0.955 0.016 245)',
} as const;
export const LAMP_OFF = {
  '--table': 'oklch(0.18 0.028 262)',
  '--ink': 'oklch(0.94 0.012 250)',
  '--muted': 'oklch(0.73 0.025 255)',
  '--rule': 'oklch(0.94 0.012 250 / 0.2)',
  '--mark': 'var(--t-accent)',
  '--glow': '0 0 0 0 transparent',
  '--light': 'oklch(0.8 0.03 250)',
} as const;

export const MUTED = 'text-(--muted)';
export const TITLE = 'font-loupe font-bold tracking-[-0.025em]';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)';

/** A link in the text: the line under it takes the accent when it is pointed at. */
export const LINKED = `underline decoration-(--rule) decoration-2 underline-offset-[5px] transition-colors duration-150 hover:decoration-(--mark) ${FOCUS}`;
/** The film: its base, one exposure on it, and the lamp shining through the letters. */
export const FILM = 'oklch(0.27 0.055 264)';
export const EXPOSURE = 'oklch(0.215 0.05 264)';
export const LIGHT = 'var(--light)';

/** The message box, in ink that follows the lamp. */
export const MESSAGE_LOOK: MessageLook = {
  label: `mb-3 block text-lg ${TITLE}`,
  frame: 'rounded-md border border-(--muted) p-4 transition-colors duration-200 focus-within:border-(--ink)',
  message: 'min-h-20 px-1 text-lg leading-snug placeholder:text-(--muted)',
  field: 'border-b border-(--muted) text-base focus:border-(--ink) focus:shadow-[0_1px_0_0_var(--ink)]',
  small: `text-sm ${MUTED}`,
  send: 'rounded-md',
};
