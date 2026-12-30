import type { Theme } from '@folix/schema';
import type { CSSProperties } from 'react';

import type { MessageLook } from '../message/look';
import { fitLongestWord } from '../fit-name';
import { getThemeStyle } from '../theme-style';
import { PAPERS } from './palette';

/**
 * Unfold's tokens. The page is the table the book lies on, so its colour comes from the papers of the
 * accent, by day and with the lamp off. Everything else is ink on that table or on bare card.
 */
export function getUnfoldStyle(theme: Theme): CSSProperties {
  const { table, tableNight, ink, pale, pop, accent } = PAPERS[theme.accent];
  return {
    ...getThemeStyle(theme, 'light'),
    '--day': table,
    '--night': tableNight,
    '--ink': ink,
    '--card': pale,
    '--pop': pop,
    '--sheet': accent,
  } as CSSProperties;
}

/** Two sizes in which the longest word still fits: next to the book, and under it on a narrow page. */
export const getTitleFit = (text: string, letter: number): CSSProperties =>
  ({
    '--beside': fitLongestWord(text, letter, 32, 40),
    '--under': fitLongestWord(text, letter, 82, 40),
  }) as CSSProperties;

/** The table, which changes colour with the lamp. */
export const TABLE =
  'bg-(--table) text-(--text) [--table:var(--day)] [--text:var(--ink)] data-night:[--table:var(--night)] data-night:[--text:var(--card)] transition-colors duration-500 motion-reduce:transition-none';
export const TITLE = 'font-unfold leading-[0.98] tracking-[-0.01em]';
export const MUTED = 'text-[color-mix(in_oklab,var(--text)_78%,var(--table))]';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-(--text)';
/** A piece of bare card with ink on it. */
export const CARD = 'bg-(--card) text-(--ink) shadow-[0_1px_0_rgb(0_0_0/0.14),0_5px_9px_-4px_rgb(0_0_0/0.3)]';
/** A link with a thick line under it that fills up behind the words. */
export const LINK =
  'bg-[linear-gradient(var(--sheet),var(--sheet))] bg-[length:100%_0.16em] bg-[position:0_100%] bg-no-repeat pb-[0.08em] transition-[background-size,color] duration-300 ease-out hover:bg-[length:100%_100%] hover:text-(--ink) motion-reduce:transition-none';

export const MESSAGE_LOOK: MessageLook = {
  label: `mb-3 block text-xl ${TITLE}`,
  frame: `rounded-[0.9rem] p-4 ring-(--text) ring-offset-2 ring-offset-(--table) focus-within:ring-2 ${CARD}`,
  message: 'min-h-16 px-1 text-[1.06rem] leading-relaxed placeholder:text-current/70',
  send: 'rounded-[0.6rem]',
};
