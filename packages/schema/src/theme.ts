import { z } from 'zod';

/**
 * Presentation choices for a portfolio. Fixed sets only: a user picks from them and can
 * never supply a free value, so no custom CSS can reach a public page.
 */

export const TEMPLATE_IDS = ['folio', 'console'] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];
export const DEFAULT_TEMPLATE_ID: TemplateId = 'folio';

export const ACCENT_IDS = ['lime', 'coral', 'sky', 'violet', 'amber'] as const;
export type AccentId = (typeof ACCENT_IDS)[number];

export const templateIdSchema = z.enum(TEMPLATE_IDS);

export const themeSchema = z.strictObject({
  accent: z.enum(ACCENT_IDS),
});

export type Theme = z.infer<typeof themeSchema>;

export const DEFAULT_THEME: Theme = { accent: 'lime' };
