import type { Theme } from '@folix/schema';
import type { CSSProperties } from 'react';

import type { MessageLook } from '../message/look';
import { getThemeStyle } from '../theme-style';

/**
 * Weft's tokens: pale flannel, blue-black yarn and the owner's accent. The cloth brings the
 * colour, so everything around it stays plain.
 */

export const INK = 'text-[oklch(0.25_0.03_265)]';
export const MUTED = 'text-[oklch(0.46_0.025_265)]';
export const FLANNEL = 'bg-[oklch(0.96_0.003_90)]';
/** White satin ribbon: what labels are woven on. */
export const SATIN =
  'bg-[oklch(0.992_0.002_100)] bg-[linear-gradient(100deg,transparent_20%,oklch(0.93_0.005_265/0.32)_48%,transparent_70%)]';
export const TITLE = 'font-weft font-(weight:--weft-weight) tracking-[-0.025em]';
export const FOCUS =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[oklch(0.25_0.03_265)]';
/** A link with a running stitch under it: the stitches close up into a seam on hover. */
export const STITCHED =
  'bg-[linear-gradient(90deg,currentColor_60%,transparent_0)] bg-[length:0.55em_2px] bg-[position:0_100%] bg-repeat-x pb-0.5 transition-[background-size] duration-200 hover:bg-[length:0.3em_2px]';

/** The theme's variables. The display font has one heavy weight: any other needs its bold. */
export function getWeftStyle(theme: Theme): CSSProperties {
  return {
    ...getThemeStyle(theme, 'light'),
    '--weft-weight': theme.fonts?.heading ? 700 : 400,
  } as CSSProperties;
}

/** The message box: a label with a stitch around it. */
export const MESSAGE_LOOK: MessageLook = {
  label: `mb-4 block text-xl ${TITLE}`,
  // A ribbon label, held by a running stitch.
  frame: `rounded-md p-5 ${SATIN} shadow-[0_1px_2px_oklch(0.25_0.03_265/0.25),0_10px_24px_-14px_oklch(0.25_0.03_265/0.5)] outline-2 -outline-offset-8 outline-dashed outline-[oklch(0.25_0.03_265/0.5)] focus-within:outline-[oklch(0.25_0.03_265)]`,
  message: 'min-h-20 px-1 pt-1 text-lg leading-snug placeholder:text-current/65',
  small: `text-sm ${MUTED}`,
  row: 'mt-4 flex justify-end pb-1',
  send: 'rounded-md',
};
