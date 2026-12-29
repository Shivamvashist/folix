import type { MessageLook } from '../message/look';

/** Deck's tokens: thick paper cards on a felt table, tinted with the owner's accent. */

export const TABLE = 'bg-[color-mix(in_oklch,var(--t-accent)_22%,oklch(0.93_0.014_85))]';
export const INK = 'text-[oklch(0.22_0.014_70)]';
export const MUTED = 'text-[oklch(0.48_0.014_70)]';
export const LINE = 'border-[oklch(0.22_0.014_70/0.12)]';
export const PAPER = 'bg-[oklch(0.988_0.005_85)]';
export const MONO = 'font-mono text-[0.68rem] tracking-[0.12em] uppercase';
export const SERIF = 'font-deck font-normal';
export const CARD_SHADOW =
  'shadow-[inset_0_1px_0_oklch(1_0_0/0.9),0_1px_2px_oklch(0.3_0.03_60/0.14),0_24px_50px_-22px_oklch(0.3_0.05_60/0.45)]';

/** Fine noise for the felt. An inline SVG, so it costs no request. */
export const FELT_NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** A small lean for each card, the same every time for the same card. */
export function leanOf(id: string): number {
  let hash = 11;
  for (const char of id) hash = (hash * 33 + char.charCodeAt(0)) % 8191;
  return ((hash % 70) - 35) / 10;
}

/** The message box: a card in an envelope. */
export const MESSAGE_LOOK: MessageLook = {
  label: `${SERIF} mb-3 block text-2xl`,
  frame:
    'rounded-2xl border border-current/50 bg-white p-4 transition-colors duration-200 focus-within:border-current',
  message: 'min-h-18 px-1 text-lg leading-snug placeholder:text-current/60',
  small: `text-sm ${MUTED}`,
  send: 'rounded-xl',
};
