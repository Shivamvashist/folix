import {
  Anybody,
  Archivo,
  Atkinson_Hyperlegible_Next,
  Bagel_Fat_One,
  Big_Shoulders,
  Fraunces,
  Gabarito,
  Gloock,
  Grenze_Gotisch,
  Hedvig_Letters_Serif,
  Instrument_Sans,
  Instrument_Serif,
  JetBrains_Mono,
  Jost,
  Newsreader,
  Oxanium,
  Space_Grotesk,
  Special_Gothic_Expanded_One,
  Young_Serif,
} from 'next/font/google';

/**
 * Fonts used only by portfolio templates. They are declared here, not in the root layout,
 * so marketing and app pages never download them. Put `TEMPLATE_FONT_CLASS` on the element
 * that wraps a rendered template.
 *
 * None is preloaded: the browser fetches a font when text on the page first needs it, so a
 * page pays only for the fonts its own template and theme use.
 */
const fraunces = Fraunces({ variable: '--font-fraunces', subsets: ['latin'], preload: false });
const jetbrainsMono = JetBrains_Mono({ variable: '--font-jetbrains', subsets: ['latin'], preload: false });
const instrumentSerif = Instrument_Serif({
  variable: '--font-instrument-serif',
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  preload: false,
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
/** Nova: the geometry of Futura, which went to the Moon on a plaque. Drawn from circles, like the sky. */
const jost = Jost({ variable: '--font-jost', subsets: ['latin'], preload: false });
/** Alcove: a round, friendly grotesque that looks good carved. */
const gabarito = Gabarito({ variable: '--font-gabarito', subsets: ['latin'], preload: false });
/** Pond: a calm serif with a little wobble in it. */
const hedvig = Hedvig_Letters_Serif({
  variable: '--font-hedvig',
  subsets: ['latin'],
  weight: '400',
  preload: false,
});

/** Loupe: drawn by the Braille Institute so that no two letters look alike, even very small. */
const atkinson = Atkinson_Hyperlegible_Next({
  variable: '--font-atkinson',
  subsets: ['latin'],
  preload: false,
  // Next has no measurements for this font to size a stand-in with, so it is named here.
  fallback: ['Arial', 'sans-serif'],
});
/** Weft: wide and heavy, so a name still reads when it is made of threads. */
const specialGothic = Special_Gothic_Expanded_One({
  variable: '--font-special-gothic',
  subsets: ['latin'],
  weight: '400',
  preload: false,
  fallback: ['Arial', 'sans-serif'],
});
/** Cameo: every letter can be narrow or very wide, so any name fills its line and gives under a pointer. */
const anybody = Anybody({ variable: '--font-anybody', subsets: ['latin'], axes: ['wdth'], preload: false });

/** Unfold: fat and round, so its letters can be cut out of card and stand. */
const bagelFat = Bagel_Fat_One({
  variable: '--font-bagel-fat',
  subsets: ['latin'],
  weight: '400',
  preload: false,
});

/** Chord: tall and narrow like a printed poster, so a name fills the page from edge to edge. */
const bigShoulders = Big_Shoulders({
  variable: '--font-big-shoulders',
  subsets: ['latin'],
  preload: false,
  // Next has no measurements for this font either, and says so on every start. So no stand-in is made.
  adjustFontFallback: false,
  fallback: ['Impact', 'Arial Narrow', 'sans-serif'],
});

/** Kiln: heavy where a letter is full and thin where it closes, like the outline of a pot. */
const gloock = Gloock({ variable: '--font-gloock', subsets: ['latin'], weight: '400', preload: false });

/** Mantle: a blackletter that can still be read. */
const grenzeGotisch = Grenze_Gotisch({
  variable: '--font-grenze-gotisch',
  subsets: ['latin'],
  preload: false,
});

/** Offered to owners as a choice. No template uses these by default. */
const spaceGrotesk = Space_Grotesk({ variable: '--font-space-grotesk', subsets: ['latin'], preload: false });
const oxanium = Oxanium({ variable: '--font-oxanium', subsets: ['latin'], preload: false });
const instrumentSans = Instrument_Sans({
  variable: '--font-instrument-sans',
  subsets: ['latin'],
  preload: false,
});

export const TEMPLATE_FONT_CLASS = [
  fraunces.variable,
  jetbrainsMono.variable,
  instrumentSerif.variable,
  archivo.variable,
  youngSerif.variable,
  newsreader.variable,
  jost.variable,
  anybody.variable,
  oxanium.variable,
  gabarito.variable,
  hedvig.variable,
  atkinson.variable,
  specialGothic.variable,
  bagelFat.variable,
  bigShoulders.variable,
  gloock.variable,
  grenzeGotisch.variable,
  spaceGrotesk.variable,
  instrumentSans.variable,
].join(' ');
