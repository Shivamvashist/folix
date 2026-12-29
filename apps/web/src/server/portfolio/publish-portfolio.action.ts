'use server';

import { countSlugChanges, findPortfolioForUser, publishPortfolio, type PublishFailure } from '@folix/db';
import {
  SLUG_CHANGE_WINDOW_DAYS,
  SLUG_CHANGES_PER_WINDOW,
  SLUG_HOLD_DAYS,
  SLUG_RELEASES_PER_WINDOW,
  slugSchema,
  type SlugIssue,
} from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { SLUG_ISSUE_MESSAGES } from '@/lib/slug-messages';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { parseStoredPortfolio } from '@/server/portfolio/parse-stored';
import { refreshPublicPages } from '@/server/portfolio/public-cache';

const inputSchema = z.strictObject({
  portfolioId: z.uuid(),
  /** ISO time of the version on the editor's screen. */
  baseUpdatedAt: z.iso.datetime(),
  slug: z.string().max(100),
});

const FAILURES: Record<
  Exclude<PublishFailure, 'notFound'>,
  { code: 'conflict' | 'limitReached' | 'forbidden'; message: string }
> = {
  takenDown: {
    code: 'forbidden',
    message: 'This page was taken down for breaking the rules, so it cannot be published.',
  },
  accountBlocked: {
    code: 'forbidden',
    message: 'One of your pages was taken down, so you cannot publish until that is sorted out.',
  },
  stale: {
    code: 'conflict',
    message: 'This portfolio was changed in another tab. Reload to see the latest, then publish.',
  },
  releaseLimit: {
    code: 'limitReached',
    message: 'This account has given up a lot of addresses lately. Try again in a few weeks.',
  },
  slugTaken: { code: 'conflict', message: 'That address is taken. Try another.' },
  slugHeld: {
    code: 'conflict',
    message: 'That address was recently given up and is on hold for now. Try another.',
  },
  changeLimit: {
    code: 'limitReached',
    message: `You can change your address ${SLUG_CHANGES_PER_WINDOW} times in ${SLUG_CHANGE_WINDOW_DAYS} days. Keep your current address for now, or try again later.`,
  },
};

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

  const { updatedAt } = portfolio;
  if (updatedAt.toISOString() !== parsed.data.baseUpdatedAt) {
    return fail(FAILURES.stale.code, FAILURES.stale.message);
  }

  // Publish only what reads cleanly in today's shape, so the public page can always render it.
  const snapshot = parseStoredPortfolio({
    content: portfolio.draftContent,
    templateId: portfolio.templateId,
    theme: portfolio.theme,
  });
  if (!snapshot) return fail('validation', 'This draft has a problem and cannot be published yet.');
  if (snapshot.content.basics.name.trim() === '') {
    return fail('validation', 'Add your name before you publish. It is the title of your page.');
  }

  const result = await publishPortfolio(db, {
    userId: user.id,
    portfolioId: portfolio.id,
    slug: slug.data,
    snapshot,
    draftUpdatedAt: updatedAt,
    holdDays: SLUG_HOLD_DAYS,
    maxChanges: SLUG_CHANGES_PER_WINDOW,
    maxReleases: SLUG_RELEASES_PER_WINDOW,
    changeWindowDays: SLUG_CHANGE_WINDOW_DAYS,
  });
  if (!result.ok) {
    if (result.reason === 'notFound') return fail('notFound', 'This portfolio no longer exists.');
    const failure = FAILURES[result.reason];
    return fail(failure.code, failure.message);
  }

  refreshPublicPages(portfolio.id, [result.slug, result.previousSlug]);
  const changes = await countSlugChanges(db, user.id, SLUG_CHANGE_WINDOW_DAYS);
  return ok({ slug: result.slug, changesLeft: Math.max(0, SLUG_CHANGES_PER_WINDOW - changes) });
}
