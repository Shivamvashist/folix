'use server';

import { saveDraft } from '@folix/db';
import { portfolioContentSchema, templateIdSchema, themeSchema } from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';

const inputSchema = z.strictObject({
  portfolioId: z.uuid(),
  /** ISO time of the version the editor loaded or last saved. */
  baseUpdatedAt: z.iso.datetime(),
  templateId: templateIdSchema,
  theme: themeSchema,
  content: portfolioContentSchema,
});

/**
 * Saves the editor's draft. The public page is not touched. If the draft was saved from
 * somewhere else since the editor loaded it, the save is refused so nothing is overwritten.
 */
export async function saveDraftAction(input: unknown): Promise<ActionResult<{ updatedAt: string }>> {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return fail('validation', 'Something on the page is too long or not valid. Shorten your last edit.');
  }

  const result = await saveDraft(db, {
    userId: user.id,
    portfolioId: parsed.data.portfolioId,
    baseUpdatedAt: new Date(parsed.data.baseUpdatedAt),
    templateId: parsed.data.templateId,
    theme: parsed.data.theme,
    content: parsed.data.content,
  });

  if (!result.ok) {
    return result.reason === 'stale'
      ? fail('conflict', 'This portfolio was changed in another tab. Reload to get the latest version.')
      : fail('notFound', 'This portfolio no longer exists.');
  }
  return ok({ updatedAt: result.updatedAt.toISOString() });
}
