import type { AccentId, Theme } from '@folix/schema';
import type { CSSProperties } from 'react';

/**
 * The accent colours a portfolio owner can pick. Each has four values so it stays readable
 * wherever a template uses it: as a solid fill, as text on that fill, and as coloured text
 * on a light or a dark page.
 */
type Accent = {
  name: string;
  solid: string;
  onSolid: string;
  textOnLight: string;
  textOnDark: string;
};

export const ACCENTS: Record<AccentId, Accent> = {
  lime: {
    name: 'Lime',
    solid: 'oklch(0.9 0.2 122)',
    onSolid: 'oklch(0.17 0.008 100)',
    textOnLight: 'oklch(0.43 0.11 128)',
    textOnDark: 'oklch(0.88 0.18 122)',
  },
  coral: {
    name: 'Coral',
    solid: 'oklch(0.74 0.17 32)',
    onSolid: 'oklch(0.18 0.02 30)',
    textOnLight: 'oklch(0.52 0.19 30)',
    textOnDark: 'oklch(0.79 0.15 32)',
  },
  sky: {
    name: 'Sky',
    solid: 'oklch(0.8 0.12 235)',
    onSolid: 'oklch(0.18 0.02 240)',
    textOnLight: 'oklch(0.47 0.15 248)',
    textOnDark: 'oklch(0.83 0.11 235)',
  },
  violet: {
    name: 'Violet',
    solid: 'oklch(0.76 0.14 300)',
    onSolid: 'oklch(0.18 0.03 300)',
    textOnLight: 'oklch(0.46 0.2 295)',
    textOnDark: 'oklch(0.82 0.12 300)',
  },
  amber: {
    name: 'Amber',
    solid: 'oklch(0.85 0.16 82)',
    onSolid: 'oklch(0.19 0.03 80)',
    textOnLight: 'oklch(0.5 0.12 68)',
    textOnDark: 'oklch(0.87 0.14 84)',
  },
};

/** CSS variables a template root sets so its classes can use the chosen accent. */
export function getAccentStyle(theme: Theme, tone: 'light' | 'dark'): CSSProperties {
  const accent = ACCENTS[theme.accent];
  return {
    '--t-accent': accent.solid,
    '--t-on-accent': accent.onSolid,
    '--t-accent-text': tone === 'light' ? accent.textOnLight : accent.textOnDark,
  } as CSSProperties;
}
