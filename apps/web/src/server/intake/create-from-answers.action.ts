'use server';

import { createPortfolioWithinLimit } from '@folix/db';
import {
  buildContentFromAnswers,
  DEFAULT_THEME,
  getMissingRequiredFields,
  intakeAnswersSchema,
  MAX_PORTFOLIOS_PER_USER,
  templateIdSchema,
} from '@folix/schema';
import { headers } from 'next/headers';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { auth } from '@/server/auth/auth';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';

const inputSchema = z.strictObject({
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

  const missing = getMissingRequiredFields(parsed.data.answers);
  if (missing.length > 0) return fail('validation', 'Your name, role and one-line summary are needed first.');

  const result = await createPortfolioWithinLimit(db, {
    userId: user.id,
    maxPerUser: MAX_PORTFOLIOS_PER_USER,
    templateId: parsed.data.templateId,
    theme: DEFAULT_THEME,
    content: buildContentFromAnswers(parsed.data.answers),
  });
  if (!result.ok) {
    return fail(
      'limitReached',
      `You already have ${MAX_PORTFOLIOS_PER_USER} portfolios. Delete one to make another.`,
    );
  }

  // Accounts made by email sign-in have no name yet. Use the one they just gave us.
  if (user.name.trim() === '') {
    try {
      await auth.api.updateUser({
        headers: await headers(),
        body: { name: parsed.data.answers.name.trim() },
      });
    } catch (error) {
      // Optional: the portfolio exists either way. The name can be set in settings.
      console.error('[intake] could not set the account name', error);
    }
  }

  return ok({ portfolioId: result.portfolioId });
}
