import type { MessageLook } from '../message/look';

/**
 * Pond's tokens: still water seen from above, pale at the top of the page and deeper towards
 * the bottom, with one dark ink that stays readable the whole way down. The owner's accent
 * colours what is alive: the koi, the pads and the float.
 */

export const INK = 'text-[oklch(0.25_0.04_215)]';
export const MUTED = 'text-[oklch(0.39_0.04_215)]';
export const SERIF = 'font-pond font-normal';
/** Pale enough to read on, for text that sits above the fish. */
export const SHALLOW = 'bg-[oklch(0.975_0.012_190/0.9)]';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[oklch(0.25_0.04_215)]';

export const WATER =
  'linear-gradient(180deg, oklch(0.95 0.022 175) 0%, oklch(0.9 0.036 185) 45%, oklch(0.83 0.05 200) 100%)';

/** A lily pad: always leaf green, with a hint of the accent in it. */
export const PAD = 'color-mix(in oklab, var(--t-accent) 14%, oklch(0.8 0.1 158))';
export const PAD_RIM = 'color-mix(in oklab, var(--t-accent) 12%, oklch(0.64 0.1 162))';

/** The message box: a patch of shallow water. */
export const MESSAGE_LOOK: MessageLook = {
  label: `mb-4 block text-center text-2xl ${SERIF}`,
  frame: `rounded-[2rem] p-5 ${SHALLOW} outline-1 -outline-offset-1 outline-current/45 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-current`,
  message: 'min-h-18 text-lg leading-relaxed placeholder:text-current/70',
  field: 'border-b border-current/50 text-base focus:border-current focus:shadow-[0_1px_0_0_currentColor]',
  small: `text-sm ${MUTED}`,
  row: 'mt-4',
  send: 'rounded-full',
};
