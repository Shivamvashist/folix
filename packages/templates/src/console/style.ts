/**
 * Console's tokens. Colours are fixed to this template, except the accent, which the owner picks.
 */

export const SCREEN = 'bg-[oklch(0.13_0.008_250)] text-[oklch(0.9_0.01_250)]';
export const WINDOW = 'border-[oklch(1_0_0)]/10 bg-[oklch(0.165_0.01_250)]';
export const DIM = 'text-[oklch(0.66_0.015_250)]';
export const RULE = 'border-[oklch(1_0_0)]/10';
export const BRIGHT = 'text-white';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--t-accent)';

export const LAMP = {
  red: 'bg-[oklch(0.68_0.19_25)]',
  yellow: 'bg-[oklch(0.84_0.16_85)]',
  green: 'bg-[oklch(0.75_0.18_145)]',
} as const;
