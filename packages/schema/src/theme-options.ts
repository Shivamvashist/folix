/**
 * Presentation choices for a portfolio. Fixed sets and bounded numbers only: a user picks from
 * them and can never supply a free value, so no custom CSS can reach a public page. No Zod in
 * this file: templates use it in the visitor's browser.
 */

export const TEMPLATE_IDS = [
  'folio',
  'console',
  'canvas',
  'index',
  'reel',
  'deck',
  'ink',
  'nova',
  'alcove',
  'pond',
  'loupe',
  'weft',
  'cameo',
  'unfold',
  'chord',
  'kiln',
  'mantle',
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

/**
 * Finished, but not released yet. Nobody can see or choose one, and it does not depend on the database.
 * To release a template take its id out of this list. Switching a released one off for a while is done
 * in the admin panel.
 */
export const HELD_TEMPLATE_IDS: readonly TemplateId[] = ['reel', 'unfold', 'chord', 'kiln', 'mantle'];

/** The templates people can know about. */
export const RELEASED_TEMPLATE_IDS: readonly TemplateId[] = TEMPLATE_IDS.filter(
  (id) => !HELD_TEMPLATE_IDS.includes(id),
);

/**
 * What a portfolio wears when its own template is not known any more or an admin has switched it off. This
 * one can never be switched off.
 */
export const DEFAULT_TEMPLATE_ID: TemplateId = 'ink';

export const ACCENT_IDS = ['lime', 'coral', 'sky', 'violet', 'amber'] as const;
export type AccentId = (typeof ACCENT_IDS)[number];

/**
 * Fonts an owner can pick for headings and for running text. Every template has fonts of its
 * own, used until the owner picks: a missing value always means "the template's own font".
 */
export const HEADING_FONT_IDS = [
  'bricolage',
  'space-grotesk',
  'gabarito',
  'archivo',
  'atkinson',
  'special-gothic',
  'jost',
  'anybody',
  'oxanium',
  'fraunces',
  'instrument-serif',
  'newsreader',
  'young-serif',
  'hedvig',
  'bagel-fat',
  'big-shoulders',
  'gloock',
  'grenze-gotisch',
  'jetbrains',
] as const;
export type HeadingFontId = (typeof HEADING_FONT_IDS)[number];

export const BODY_FONT_IDS = ['geist', 'instrument-sans', 'atkinson', 'newsreader', 'jetbrains'] as const;
export type BodyFontId = (typeof BODY_FONT_IDS)[number];

/** How fast Reel plays a clip left on automatic timing. */
export const REEL_PACES = ['relaxed', 'natural', 'brisk'] as const;
export type ReelPace = (typeof REEL_PACES)[number];
export const DEFAULT_REEL_PACE: ReelPace = 'natural';

/** Bounds for a clip length the owner sets by hand, in seconds. */
export const REEL_CLIP_SECONDS = { min: 3, max: 60 } as const;

/** The characters an owner can pick to stand for them in Cameo. */
export const AVATAR_IDS = [
  'bucket',
  'shades',
  'grillz',
  'turban',
  'beanie',
  'bubblegum',
  'headphones',
  'wink',
  'dandy',
] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];
export const DEFAULT_AVATAR_ID: AvatarId = 'headphones';
/** Characters that were taken out. A portfolio saved with one gets the character nearest to it. */
export const RETIRED_AVATARS: Readonly<Record<string, AvatarId>> = {
  quiff: 'headphones',
  curls: 'wink',
  bun: 'bubblegum',
  bob: 'bubblegum',
  scarf: 'wink',
  butterflies: 'bubblegum',
  silver: 'dandy',
  robot: 'headphones',
  cat: 'wink',
};
/** Who stands in for Shivam, whose name the example content uses. */
export const DEMO_AVATAR_ID: AvatarId = 'bucket';
