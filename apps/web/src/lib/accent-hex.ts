import type { AccentId } from '@folix/schema';

/* What draws pictures reads neither CSS variables nor oklch: these mirror the tokens and the accents. */
/* eslint-disable no-restricted-syntax */
export const INK_HEX = '#1a1a17';
export const BONE_HEX = '#f6f4ef';
export const MUTED_HEX = '#77756d';
export const ACCENT_HEX: Record<AccentId, string> = {
  lime: '#c8f03c',
  coral: '#f47a5c',
  sky: '#82c6f2',
  violet: '#bf9bf2',
  amber: '#f3c64a',
};
/* eslint-enable no-restricted-syntax */
