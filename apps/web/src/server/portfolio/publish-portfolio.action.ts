'use server';

import { countSlugChanges, findPortfolioForUser } from '@folix/db';
import { SLUG_CHANGE_WINDOW_DAYS, SLUG_CHANGES_PER_WINDOW, slugSchema, type SlugIssue } from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { SLUG_ISSUE_MESSAGES } from '@/lib/slug-messages';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { refreshPublicPages } from '@/server/portfolio/public-cache';
import { failAsStale, publishDraft } from '@/server/portfolio/publish-draft';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({
  portfolioId: z.uuid(),
  /** ISO time of the version on the editor's screen. */
  baseUpdatedAt: z.iso.datetime(),
  slug: z.string().max(100),
});

export type PublishResult = {
  slug: string;
  /** Address changes the account has left in the current window. */
  changesLeft: number;
};

/**
 * Publishes the saved draft at the given address. The draft, its template and its theme are
 * copied into a snapshot, which is all the public page reads. Changing the address holds the
 * old one for 30 days, during which it redirects here.
 */
export async function publishPortfolioAction(input: unknown): Promise<ActionResult<PublishResult>> {
  const user = await requireUser();
  const overuse = await limitAction('publish', user.id);
  if (overuse) return overuse;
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

  if (portfolio.updatedAt.toISOString() !== parsed.data.baseUpdatedAt) return failAsStale();

  const result = await publishDraft({ portfolio, slug: slug.data, mode: 'publish' });
  if (!result.ok) return result;

  refreshPublicPages(portfolio.id, [result.data.slug, result.data.previousSlug]);
  const changes = await countSlugChanges(db, user.id, SLUG_CHANGE_WINDOW_DAYS);
  return ok({ slug: result.data.slug, changesLeft: Math.max(0, SLUG_CHANGES_PER_WINDOW - changes) });
}
