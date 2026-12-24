import type { BodyFontId, HeadingFontId } from '@folix/schema';

/**
 * The fonts an owner can pick. `family` is a CSS value: the variables are set by the app
 * (apps/web/src/lib/template-fonts.ts and the root layout), so nothing here loads a file.
 */
type FontOption = { name: string; family: string };

const SANS = 'ui-sans-serif, system-ui, sans-serif';
const SERIF = "Georgia, 'Times New Roman', serif";
const MONO = 'ui-monospace, monospace';

export const HEADING_FONTS: Record<HeadingFontId, FontOption> = {
  bricolage: { name: 'Bricolage', family: `var(--font-bricolage), ${SANS}` },
  'space-grotesk': { name: 'Space Grotesk', family: `var(--font-space-grotesk), ${SANS}` },
  gabarito: { name: 'Gabarito', family: `var(--font-gabarito), ${SANS}` },
  archivo: { name: 'Archivo', family: `var(--font-archivo), ${SANS}` },
  oxanium: { name: 'Oxanium', family: `var(--font-oxanium), ${SANS}` },
  fraunces: { name: 'Fraunces', family: `var(--font-fraunces), ${SERIF}` },
  'instrument-serif': { name: 'Instrument Serif', family: `var(--font-instrument-serif), ${SERIF}` },
  newsreader: { name: 'Newsreader', family: `var(--font-newsreader), ${SERIF}` },
  'young-serif': { name: 'Young Serif', family: `var(--font-young-serif), ${SERIF}` },
  hedvig: { name: 'Hedvig', family: `var(--font-hedvig), ${SERIF}` },
  jetbrains: { name: 'JetBrains Mono', family: `var(--font-jetbrains), ${MONO}` },
};

export const BODY_FONTS: Record<BodyFontId, FontOption> = {
  geist: { name: 'Geist', family: `var(--font-geist-sans), ${SANS}` },
  'instrument-sans': { name: 'Instrument Sans', family: `var(--font-instrument-sans), ${SANS}` },
  newsreader: { name: 'Newsreader', family: `var(--font-newsreader), ${SERIF}` },
  jetbrains: { name: 'JetBrains Mono', family: `var(--font-jetbrains), ${MONO}` },
};
