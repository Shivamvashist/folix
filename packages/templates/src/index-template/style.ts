import type { MessageLook } from '../message/look';

/**
 * Index's fixed palette. Near-white paper, one ink, one muted ink, hairlines. Colour comes only
 * from the owner's accent, and only in small doses: the selection mark, the email underline.
 */
export const PAPER = 'bg-[oklch(0.985_0.002_95)] text-[oklch(0.17_0.006_265)]';
export const MUTED = 'text-[oklch(0.52_0.008_265)]';
export const LINE = 'border-[oklch(0.17_0.006_265)]/12';
export const MONO = 'font-mono text-[0.7rem] tracking-[0.14em] uppercase';
export const EYEBROW = `${MONO} ${MUTED} flex flex-wrap items-center gap-x-3 gap-y-1`;
export const TITLE =
  'font-index text-[clamp(2.4rem,5.6cqi,5rem)] leading-[1.02] font-normal tracking-[-0.02em] text-balance';

/** The message box: a blank line to write on, set like the titles. */
export const MESSAGE_LOOK: MessageLook = {
  label: `${EYEBROW} mb-5`,
  frame: 'border-t-2 border-current pt-4',
  message:
    'min-h-20 font-index text-[clamp(1.5rem,3cqi,2.25rem)] leading-tight italic placeholder:text-current/60',
  small: `text-sm ${MUTED}`,
  row: 'mt-6 flex justify-start',
  send: 'rounded-none',
};
