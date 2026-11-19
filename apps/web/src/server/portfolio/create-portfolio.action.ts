'use server';

import { createPortfolioWithinLimit } from '@folix/db';
import {
  createStarterContent,
  DEFAULT_TEMPLATE_ID,
  DEFAULT_THEME,
  MAX_PORTFOLIOS_PER_USER,
  portfolioContentSchema,
  templateIdSchema,
  type PortfolioContent,
} from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';

const inputSchema = z.strictObject({
  /** Content built by an intake flow. Left out, the portfolio starts from example content. */
  content: portfolioContentSchema.optional(),
  templateId: templateIdSchema.optional(),
});

/** Creates a portfolio for the signed-in user, up to the limit. */
export async function createPortfolioAction(input: unknown): Promise<ActionResult<{ portfolioId: string }>> {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input ?? {});
  if (!parsed.success)
    return fail('validation', 'Some of those details could not be saved. Check them and try again.');

  const content: PortfolioContent =
    parsed.data.content ?? createStarterContent({ name: user.name, email: user.email });

  const result = await createPortfolioWithinLimit(db, {
    userId: user.id,
    maxPerUser: MAX_PORTFOLIOS_PER_USER,
    templateId: parsed.data.templateId ?? DEFAULT_TEMPLATE_ID,
    theme: DEFAULT_THEME,
    content,
  });
  if (!result.ok) {
    return fail(
      'limitReached',
      `You can have ${MAX_PORTFOLIOS_PER_USER} portfolios. Delete one to make another.`,
    );
  }
  return ok({ portfolioId: result.portfolioId });
}
