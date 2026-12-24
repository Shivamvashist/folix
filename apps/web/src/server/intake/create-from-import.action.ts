'use server';

import { applyImport, getMissingBasics, portfolioContentSchema, templateIdSchema } from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { createFromContent } from '@/server/intake/create-from-content';

const inputSchema = z.strictObject({
  portfolioId: z.uuid(),
  /** What the person reviewed, with the items they left out already removed. */
  content: portfolioContentSchema,
  templateId: templateIdSchema,
});

/**
 * Creates a portfolio from details reviewed on the import screen. The source portfolio is not
 * read here: the person has already seen and edited the copy, and it must still work if the
 * source was changed or deleted in the meantime.
 */
export async function createFromImportAction(input: unknown): Promise<ActionResult<{ portfolioId: string }>> {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return fail('validation', 'Something is too long or not valid. Go back, shorten it and try again.');
  }

  const { portfolioId, templateId } = parsed.data;
  // Applied again here, so blank items and empty sections never depend on the browser.
  const content = applyImport({ content: parsed.data.content, leftOut: [] });
  if (getMissingBasics(content).length > 0) {
    return fail('validation', 'Your name, role and one-line summary are needed first.');
  }
  return createFromContent({ user, portfolioId, templateId, content });
}
