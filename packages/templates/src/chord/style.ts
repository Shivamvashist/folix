import type { Theme } from '@folix/schema';
import type { CSSProperties } from 'react';

import type { MessageLook } from '../message/look';
import { getThemeStyle } from '../theme-style';

/**
 * Chord's tokens: a poster printed in three inks. The accent floods the page, near-black does the
 * talking, and bare paper is for everything that has to be read at length.
 */
export function getChordStyle(theme: Theme): CSSProperties {
  return {
    ...getThemeStyle(theme, 'light'),
    '--black': 'oklch(0.17 0.012 60)',
    '--bare': 'oklch(0.968 0.009 85)',
  } as CSSProperties;
}

export const FLOOD = 'bg-(--t-accent) text-(--black)';
/** A sheet pasted over the strings. Each knows its own quiet colour. */
export const GROUNDS = {
  bare: 'bg-(--bare) text-(--black) [--quiet:oklch(0.43_0.015_60)] [--loud:var(--black)] [--loud-text:var(--bare)]',
  black:
    'bg-(--black) text-(--bare) [--quiet:oklch(0.76_0.012_80)] [--loud:var(--t-accent)] [--loud-text:var(--t-on-accent)]',
} as const;
export type GroundName = keyof typeof GROUNDS;

export const LOUD = 'font-chord font-black uppercase leading-[0.93] tracking-[-0.005em]';
export const TITLE = 'font-chord font-extrabold uppercase leading-[0.96]';
/** For an address, which keeps its letters as they are. */
export const ADDRESS = 'font-chord font-extrabold leading-tight tracking-[0.005em]';
export const QUIET = 'text-(--quiet)';
export const FOCUS =
  'outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-current';
/** A link on a line, which swings when it is touched. */
export const LINK =
  'underline decoration-2 underline-offset-[0.24em] transition-[text-underline-offset] duration-300 ease-[cubic-bezier(0.3,2.6,0.5,1)] hover:underline-offset-[0.36em] motion-reduce:transition-none';

export const MESSAGE_LOOK: MessageLook = {
  label: `mb-3 block text-2xl ${TITLE}`,
  frame:
    'border-3 border-current p-4 focus-within:shadow-[0.4rem_0.4rem_0_var(--t-accent)] transition-shadow duration-200',
  message: 'min-h-16 px-1 text-[1.06rem] leading-relaxed placeholder:text-current/70',
  send: 'rounded-none',
};
