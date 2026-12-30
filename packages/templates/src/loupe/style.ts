import type { MessageLook } from '../message/look';

/**
 * Loupe's tokens: cool white paper, blue-black ink, and the owner's accent, which is mostly seen
 * through the glass. One typeface, drawn to be read when it is very small.
 */
export const PAPER = {
  '--paper': 'oklch(0.982 0.003 240)',
  '--ink': 'oklch(0.25 0.04 262)',
  '--muted': 'oklch(0.46 0.03 262)',
  '--rule': 'oklch(0.25 0.04 262 / 0.2)',
  '--mark': 'var(--t-accent-text)',
} as const;

export const MUTED = 'text-(--muted)';
export const TITLE = 'font-loupe font-bold tracking-[-0.025em]';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ink)';

/** A link in the text: the line under it takes the accent when it is pointed at. */
export const LINKED = `underline decoration-(--rule) decoration-2 underline-offset-[5px] transition-colors duration-150 hover:decoration-(--mark) ${FOCUS}`;
/** The message box: a plain card. */
export const MESSAGE_LOOK: MessageLook = {
  label: `mb-3 block text-lg ${TITLE}`,
  frame: 'rounded-md border border-(--muted) p-4 transition-colors duration-200 focus-within:border-(--ink)',
  message: 'min-h-20 px-1 text-lg leading-snug placeholder:text-(--muted)',
  field: 'border-b border-(--muted) text-base focus:border-(--ink) focus:shadow-[0_1px_0_0_var(--ink)]',
  small: `text-sm ${MUTED}`,
  send: 'rounded-md',
};
