import type { AvatarId, Theme } from '@folix/schema';
import type { CSSProperties } from 'react';

import { ACCENTS } from '../accents';
import type { MessageLook } from '../message/look';
import { getThemeStyle } from '../theme-style';
import { AVATARS } from './avatar-data';

/**
 * Cameo's tokens: near-black where the character greets and says goodbye, bone paper in between,
 * one heavy typeface whose letters can be any width, and the owner's accent.
 */
export const NIGHT = 'bg-[oklch(0.185_0.006_70)] text-[oklch(0.95_0.008_85)]';
export const PAPER = 'bg-[oklch(0.955_0.007_85)] text-[oklch(0.2_0.008_70)]';
export const MUTED_ON_NIGHT = 'text-[oklch(0.76_0.01_80)]';
export const MUTED = 'text-[oklch(0.44_0.012_70)]';
export const LINE = 'border-[oklch(0.2_0.008_70/0.16)]';

/** Titles inside a section: the display font, a little narrower than normal. */
export const TITLE = 'font-cameo font-black [font-stretch:88%] tracking-[-0.01em]';
/** Capitals set tight, for the greeting and for figures. */
export const LOUD = 'font-cameo font-black uppercase';

export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current';
/** A link drawn under by hand: the line turns into a wave. */
export const SCRIBBLED =
  'underline decoration-[1.5px] underline-offset-[0.28em] transition-[text-decoration-color] duration-300 hover:decoration-wavy hover:decoration-(--t-accent-text)';

export function getCameoStyle(theme: Theme): CSSProperties {
  return getThemeStyle(theme, 'dark');
}

/** On paper, coloured text needs the accent's darker shade. */
export function getPaperStyle(theme: Theme): CSSProperties {
  return { '--t-accent-text': ACCENTS[theme.accent].textOnLight } as CSSProperties;
}

/** The height most pictures have: a taller one is shown taller, but not by all of it. */
const USUAL_HEIGHT = 740;

/**
 * The measures of a stage: how tall it is, how big the character stands on it, and where. All
 * are CSS lengths worked out by the browser, so nothing moves once the page has loaded.
 */
export function getStageStyle(avatar: AvatarId): CSSProperties {
  const { width, height, middle, eyes } = AVATARS[avatar];
  const [, down, radius] = eyes[0];
  const tall = Math.sqrt(height / USUAL_HEIGHT);
  // Hiding behind an edge, a head shows down to just below its eyes.
  const peek = down + (radius * width * 0.95) / height;
  return {
    '--tall': `calc(var(--head) * ${tall.toFixed(3)})`,
    '--wide': `calc(var(--head) * ${((tall * width) / height).toFixed(3)})`,
    '--shift': `${((0.5 - middle) * 100).toFixed(1)}%`,
    '--peek': `calc(var(--tall) * ${peek.toFixed(3)})`,
  } as CSSProperties;
}

/**
 * `--stage` is at least a full window, `--head` follows both the width and the height there is
 * (`--fill` is its share of the height on a narrow page),
 * and `--pin` is where the stage stops: at the top, or higher in a window lower than the stage.
 */
export const STAGE =
  '[--lip:2.75rem] [--stage:max(calc(100svh-var(--page-top,0px)),47rem)] [--head:min(86cqi,calc(var(--stage)*var(--fill,0.45)))] [--pin:calc(100svh-var(--stage))] @4xl:[--lip:3.5rem] @4xl:[--stage:max(calc(100svh-var(--page-top,0px)),40rem)] @4xl:[--head:min(46cqi,calc(var(--stage)*0.63))]';

/** The message box. */
export const MESSAGE_LOOK: MessageLook = {
  label: `mb-3 block text-lg ${TITLE}`,
  frame:
    'rounded-[1.25rem] border-2 border-current/50 p-4 transition-colors duration-200 focus-within:border-current',
  message: 'min-h-14 px-1 text-[1.08rem] leading-relaxed placeholder:text-current/70',
  send: 'rounded-xl',
};
