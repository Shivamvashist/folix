import type { Rgb } from './loom';

/** The yarns a page is woven from: two that never change and four made from the owner's accent. */
export type Palette = Record<'ink' | 'wool' | 'accent' | 'tint' | 'dusk' | 'shade', Rgb>;

const INK_YARN = 'oklch(0.25 0.03 265)';
const WOOL_YARN = 'oklch(0.94 0.014 90)';

/** Browser only: reads a CSS colour as numbers by painting one pixel with it. */
export function createPalette(accent: string): Palette {
  const [ink, wool, solid] = [readColour(INK_YARN), readColour(WOOL_YARN), readColour(accent)];
  return {
    ink,
    wool,
    accent: solid,
    tint: blend(solid, wool, 0.55),
    dusk: blend(solid, ink, 0.17),
    shade: blend(solid, ink, 0.38),
  };
}

function readColour(colour: string): Rgb {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return [128, 128, 128];
  context.fillStyle = colour;
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
  return [red, green, blue];
}

/** `amount` 0 is all `from`, 1 is all `to`. */
export function blend(from: Rgb, to: Rgb, amount: number): Rgb {
  const at = (channel: 0 | 1 | 2) => Math.round(from[channel] + (to[channel] - from[channel]) * amount);
  return [at(0), at(1), at(2)];
}
