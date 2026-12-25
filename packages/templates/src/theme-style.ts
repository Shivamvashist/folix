import type { HeadingFontId, Theme } from '@folix/schema';
import type { CSSProperties } from 'react';

import { ACCENTS } from './accents';
import { BODY_FONTS, HEADING_FONTS } from './fonts';

/**
 * The CSS variables a template root sets so its classes follow the owner's theme: the accent,
 * and the fonts when the owner picked any. The font tokens in globals.css read `--t-heading`
 * and `--t-body` first and fall back to the template's own font, so an unset variable is right.
 */
export function getThemeStyle(theme: Theme, tone: 'light' | 'dark'): CSSProperties {
  const accent = ACCENTS[theme.accent];
  const { heading, body } = theme.fonts ?? {};
  return {
    '--t-accent': accent.solid,
    '--t-on-accent': accent.onSolid,
    '--t-accent-text': tone === 'light' ? accent.textOnLight : accent.textOnDark,
    ...(heading ? { '--t-heading': HEADING_FONTS[heading].family } : {}),
    ...(body ? { '--t-body': BODY_FONTS[body].family } : {}),
  } as CSSProperties;
}

/** How wide headings run in the owner's font, or in the template's own while none is picked. */
export function getHeadingWidth(theme: Theme, own: HeadingFontId): number {
  return HEADING_FONTS[theme.fonts?.heading ?? own].letter;
}
