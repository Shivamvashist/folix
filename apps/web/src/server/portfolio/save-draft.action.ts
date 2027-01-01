'use server';

import { saveDraft } from '@folix/db';
import { portfolioContentSchema, type TemplateId, templateIdSchema, themeSchema } from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { limitAction } from '@/server/rate-limit/limit-action';
import { listOffTemplateIds } from '@/server/templates/template-availability';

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
export async function saveDraftAction(
  input: unknown,
): Promise<ActionResult<{ updatedAt: string; offTemplates: TemplateId[] }>> {
  // Not `requireUser()`: it would send the browser away from the editor, and the edit with it.
  const user = await getCurrentUser();
  if (!user) {
    return fail('unauthenticated', 'You are signed out. Sign in in a new tab, then try again here.');
  }
  const overuse = await limitAction('saveDraft', user.id);
  if (overuse) return overuse;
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
  // An editor can be open for hours. This is how it hears that a template was switched off meanwhile.
  return ok({ updatedAt: result.updatedAt.toISOString(), offTemplates: await listOffTemplateIds() });
}
