'use server';

import {
  buildContentFromAnswers,
  getMissingRequiredFields,
  intakeAnswersSchema,
  templateIdSchema,
} from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { createFromContent } from '@/server/intake/create-from-content';

const inputSchema = z.strictObject({
  portfolioId: z.uuid(),
  answers: intakeAnswersSchema,
  templateId: templateIdSchema,
});

/**
 * Creates a portfolio from intake answers (quick form or CV). The content is built on the
 * server from the answers, so a client can never send content the answers do not support.
 */
export async function createFromAnswersAction(
  input: unknown,
): Promise<ActionResult<{ portfolioId: string }>> {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'Some answers are too long. Shorten them and try again.');

  const { portfolioId, answers, templateId } = parsed.data;
  if (getMissingRequiredFields(answers).length > 0) {
    return fail('validation', 'Your name, role and one-line summary are needed first.');
  }
  return createFromContent({ user, portfolioId, templateId, content: buildContentFromAnswers(answers) });
}
