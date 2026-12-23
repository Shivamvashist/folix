import {
  Archivo,
  Fraunces,
  Instrument_Serif,
  JetBrains_Mono,
  Newsreader,
  Oxanium,
  Young_Serif,
} from 'next/font/google';

/**
 * Fonts used only by portfolio templates. They are declared here, not in the root layout,
 * so marketing and app pages never download them. Put `TEMPLATE_FONT_CLASS` on the element
 * that wraps a rendered template.
 *
 * Fonts used by one template only are not preloaded: the browser fetches them when that
 * template's text first needs them, so a page in another template does not pay for them.
 */
const fraunces = Fraunces({ variable: '--font-fraunces', subsets: ['latin'] });
const jetbrainsMono = JetBrains_Mono({ variable: '--font-jetbrains', subsets: ['latin'] });
const instrumentSerif = Instrument_Serif({
  variable: '--font-instrument-serif',
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
});
/** Reel: a variable width axis, so titles can run expanded like film credits. */
const archivo = Archivo({
  variable: '--font-archivo',
  subsets: ['latin'],
  axes: ['wdth'],
  preload: false,
});
const youngSerif = Young_Serif({
  variable: '--font-young-serif',
  subsets: ['latin'],
  weight: '400',
  preload: false,
});
/** Ink: a text serif with an optical size axis and a true italic, for the signature name. */
const newsreader = Newsreader({
  variable: '--font-newsreader',
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  preload: false,
});
/** Nova: squared, technical letterforms for the HUD display type. */
const oxanium = Oxanium({ variable: '--font-oxanium', subsets: ['latin'], preload: false });

export const TEMPLATE_FONT_CLASS = [
  fraunces.variable,
  jetbrainsMono.variable,
  instrumentSerif.variable,
  archivo.variable,
  youngSerif.variable,
  newsreader.variable,
  oxanium.variable,
].join(' ');
