'use server';

import { findPortfolioForUser, publishPortfolio } from '@folix/db';
import { slugSchema, type SlugIssue } from '@folix/schema';
import { updateTag } from 'next/cache';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { SLUG_ISSUE_MESSAGES } from '@/lib/slug-messages';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { parseStoredPortfolio } from '@/server/portfolio/parse-stored';
import { getPortfolioTag } from '@/server/portfolio/portfolio-data';

const inputSchema = z.strictObject({
  portfolioId: z.uuid(),
  slug: z.string().max(100),
});

/**
 * Publishes the saved draft at the given address. The draft, its template and its theme are
 * copied into a snapshot, which is all the public page reads.
 */
export async function publishPortfolioAction(input: unknown): Promise<ActionResult<{ slug: string }>> {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That address is not valid.');

  const slug = slugSchema.safeParse(parsed.data.slug);
  if (!slug.success) {
    const issue = slug.error.issues[0]?.message as SlugIssue | undefined;
    const message = issue ? SLUG_ISSUE_MESSAGES[issue] : 'That address is not valid.';
    return fail('validation', message, { slug: [message] });
  }

  const portfolio = await findPortfolioForUser(db, user.id, parsed.data.portfolioId);
  if (!portfolio) return fail('notFound', 'This portfolio no longer exists.');

  // Publish only what reads cleanly in today's shape, so the public page can always render it.
  const snapshot = parseStoredPortfolio({
    content: portfolio.draftContent,
    templateId: portfolio.templateId,
    theme: portfolio.theme,
  });
  if (!snapshot) return fail('validation', 'This draft has a problem and cannot be published yet.');

  const result = await publishPortfolio(db, {
    userId: user.id,
    portfolioId: portfolio.id,
    slug: slug.data,
    snapshot,
  });
  if (!result.ok) {
    if (result.reason === 'slugTaken') {
      const message = 'That address is taken. Try another.';
      return fail('conflict', message, { slug: [message] });
    }
    return fail('notFound', 'This portfolio no longer exists.');
  }

  updateTag(getPortfolioTag(result.slug));
  if (result.previousSlug && result.previousSlug !== result.slug)
    updateTag(getPortfolioTag(result.previousSlug));
  return ok({ slug: result.slug });
}
