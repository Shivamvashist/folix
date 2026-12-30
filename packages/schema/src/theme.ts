import { z } from 'zod';

import {
  ACCENT_IDS,
  AVATAR_IDS,
  BODY_FONT_IDS,
  HEADING_FONT_IDS,
  REEL_CLIP_SECONDS,
  REEL_PACES,
  RETIRED_AVATARS,
  TEMPLATE_IDS,
} from './theme-options';

/** What the server accepts as a theme. The sets it picks from are in `theme-options.ts`. */
export const fontChoiceSchema = z.strictObject({
  heading: z.enum(HEADING_FONT_IDS).optional(),
  body: z.enum(BODY_FONT_IDS).optional(),
});
export type FontChoice = z.infer<typeof fontChoiceSchema>;

export const templateIdSchema = z.enum(TEMPLATE_IDS);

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

const avatarSchema = z.preprocess(
  (value) =>
    typeof value === 'string' && Object.hasOwn(RETIRED_AVATARS, value) ? RETIRED_AVATARS[value] : value,
  z.enum(AVATAR_IDS),
);

export const themeSchema = z.strictObject({
  accent: z.enum(ACCENT_IDS),
  /** Missing means the template's own fonts. */
  fonts: fontChoiceSchema.optional(),
  /** Reel only. Missing means automatic timing at the natural pace. */
  reel: reelTimingSchema.optional(),
  /** Cameo only. Missing means `DEFAULT_AVATAR_ID`. */
  avatar: avatarSchema.optional(),
});

export type Theme = z.infer<typeof themeSchema>;

export const DEFAULT_THEME: Theme = { accent: 'lime' };
