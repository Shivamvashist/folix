import { z } from 'zod';

/**
 * Presentation choices for a portfolio. Fixed sets and bounded numbers only: a user picks from
 * them and can never supply a free value, so no custom CSS can reach a public page.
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
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];
export const DEFAULT_TEMPLATE_ID: TemplateId = 'folio';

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
  'jetbrains',
] as const;
export type HeadingFontId = (typeof HEADING_FONT_IDS)[number];

export const BODY_FONT_IDS = ['geist', 'instrument-sans', 'atkinson', 'newsreader', 'jetbrains'] as const;
export type BodyFontId = (typeof BODY_FONT_IDS)[number];

export const fontChoiceSchema = z.strictObject({
  heading: z.enum(HEADING_FONT_IDS).optional(),
  body: z.enum(BODY_FONT_IDS).optional(),
});
export type FontChoice = z.infer<typeof fontChoiceSchema>;

export const templateIdSchema = z.enum(TEMPLATE_IDS);

/** How fast Reel plays a clip left on automatic timing. */
export const REEL_PACES = ['relaxed', 'natural', 'brisk'] as const;
export type ReelPace = (typeof REEL_PACES)[number];
export const DEFAULT_REEL_PACE: ReelPace = 'natural';

/** Bounds for a clip length the owner sets by hand, in seconds. */
export const REEL_CLIP_SECONDS = { min: 3, max: 60 } as const;
/** More than any portfolio can have clips (1 + 12 projects + 12 roles + 3), so stale ids never block a save. */
const MAX_TIMED_CLIPS = 40;

export const reelTimingSchema = z.strictObject({
  pace: z.enum(REEL_PACES),
  /** Clip id to seconds. A clip without an entry is timed by its reading length. */
  seconds: z
    .record(z.string().min(1).max(60), z.number().int().min(REEL_CLIP_SECONDS.min).max(REEL_CLIP_SECONDS.max))
    .refine((value) => Object.keys(value).length <= MAX_TIMED_CLIPS, 'Too many clip timings.'),
});

export type ReelTiming = z.infer<typeof reelTimingSchema>;

/** The characters an owner can pick to stand for them in Cameo. */
export const AVATAR_IDS = [
  'bucket',
  'shades',
  'quiff',
  'curls',
  'bun',
  'beanie',
  'bob',
  'turban',
  'scarf',
  'silver',
  'robot',
  'cat',
] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];
export const DEFAULT_AVATAR_ID: AvatarId = 'quiff';
/** Who stands in for Shivam, whose name the example content uses. */
export const DEMO_AVATAR_ID: AvatarId = 'bucket';

export const themeSchema = z.strictObject({
  accent: z.enum(ACCENT_IDS),
  /** Missing means the template's own fonts. */
  fonts: fontChoiceSchema.optional(),
  /** Reel only. Missing means automatic timing at the natural pace. */
  reel: reelTimingSchema.optional(),
  /** Cameo only. Missing means `DEFAULT_AVATAR_ID`. */
  avatar: z.enum(AVATAR_IDS).optional(),
});

export type Theme = z.infer<typeof themeSchema>;

export const DEFAULT_THEME: Theme = { accent: 'lime' };
