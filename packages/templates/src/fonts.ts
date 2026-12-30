import type { BodyFontId, HeadingFontId } from '@folix/schema';

/**
 * The fonts an owner can pick. `family` is a CSS value: the variables are set by the app
 * (apps/web/src/lib/template-fonts.ts and the root layout), so nothing here loads a file.
 */
type FontOption = { name: string; family: string };
type HeadingFontOption = FontOption & {
  /**
   * How wide its letters run at most, measured with real names: 1 is a wide display font. A
   * name is fitted to the room it has with this (`fit-name.ts`).
   */
  letter: number;
};

const SANS = 'ui-sans-serif, system-ui, sans-serif';
const SERIF = "Georgia, 'Times New Roman', serif";
const MONO = 'ui-monospace, monospace';

export const HEADING_FONTS: Record<HeadingFontId, HeadingFontOption> = {
  bricolage: { name: 'Bricolage', family: `var(--font-bricolage), ${SANS}`, letter: 0.87 },
  'space-grotesk': { name: 'Space Grotesk', family: `var(--font-space-grotesk), ${SANS}`, letter: 0.84 },
  gabarito: { name: 'Gabarito', family: `var(--font-gabarito), ${SANS}`, letter: 0.79 },
  archivo: { name: 'Archivo', family: `var(--font-archivo), ${SANS}`, letter: 0.84 },
  atkinson: { name: 'Atkinson', family: `var(--font-atkinson), ${SANS}`, letter: 0.84 },
  'special-gothic': { name: 'Special Gothic', family: `var(--font-special-gothic), ${SANS}`, letter: 1 },
  jost: { name: 'Jost', family: `var(--font-jost), ${SANS}`, letter: 0.8 },
  anybody: { name: 'Anybody', family: `var(--font-anybody), ${SANS}`, letter: 1.16 },
  oxanium: { name: 'Oxanium', family: `var(--font-oxanium), ${SANS}`, letter: 0.84 },
  fraunces: { name: 'Fraunces', family: `var(--font-fraunces), ${SERIF}`, letter: 0.88 },
  'instrument-serif': {
    name: 'Instrument Serif',
    family: `var(--font-instrument-serif), ${SERIF}`,
    letter: 0.62,
  },
  newsreader: { name: 'Newsreader', family: `var(--font-newsreader), ${SERIF}`, letter: 0.87 },
  'young-serif': { name: 'Young Serif', family: `var(--font-young-serif), ${SERIF}`, letter: 0.95 },
  hedvig: { name: 'Hedvig', family: `var(--font-hedvig), ${SERIF}`, letter: 0.83 },
  'bagel-fat': { name: 'Bagel Fat', family: `var(--font-bagel-fat), ${SANS}`, letter: 0.95 },
  'big-shoulders': { name: 'Big Shoulders', family: `var(--font-big-shoulders), ${SANS}`, letter: 0.62 },
  gloock: { name: 'Gloock', family: `var(--font-gloock), ${SERIF}`, letter: 0.9 },
  'grenze-gotisch': { name: 'Grenze Gotisch', family: `var(--font-grenze-gotisch), ${SERIF}`, letter: 0.62 },
  jetbrains: { name: 'JetBrains Mono', family: `var(--font-jetbrains), ${MONO}`, letter: 1.12 },
};

export const BODY_FONTS: Record<BodyFontId, FontOption> = {
  geist: { name: 'Geist', family: `var(--font-geist-sans), ${SANS}` },
  'instrument-sans': { name: 'Instrument Sans', family: `var(--font-instrument-sans), ${SANS}` },
  atkinson: { name: 'Atkinson', family: `var(--font-atkinson), ${SANS}` },
  newsreader: { name: 'Newsreader', family: `var(--font-newsreader), ${SERIF}` },
  jetbrains: { name: 'JetBrains Mono', family: `var(--font-jetbrains), ${MONO}` },
};
