import 'server-only';

import { type PortfolioRow, type PublishFailure, type PublishMode, publishPortfolio } from '@folix/db';
import {
  isPremiumTemplate,
  SLUG_CHANGE_WINDOW_DAYS,
  SLUG_CHANGES_PER_WINDOW,
  SLUG_HOLD_DAYS,
  SLUG_RELEASES_PER_WINDOW,
} from '@folix/schema';
import { getTemplate } from '@folix/templates';

import { IS_PREMIUM_ON, isComingSoon } from '@/config/premium';
import { type ActionResult, fail, ok } from '@/lib/action-result';
import { db } from '@/server/db';
import { parseStoredPortfolio } from '@/server/portfolio/parse-stored';
import { getAccess } from '@/server/premium/access';
import { listOffTemplateIds, toPublishable } from '@/server/templates/template-availability';

const FAILURES: Record<
  Exclude<PublishFailure, 'notFound'>,
  { code: 'conflict' | 'limitReached' | 'forbidden'; message: string }
> = {
  notLive: { code: 'conflict', message: 'This page is not public any more. Reload to see the latest.' },
  autoOff: { code: 'forbidden', message: 'Publishing by itself is switched off for this page.' },
  takenDown: {
    code: 'forbidden',
    message: 'This page was taken down for breaking the rules, so it cannot be published.',
  },
  accountBlocked: {
    code: 'forbidden',
    message: 'One of your pages was taken down, so you cannot publish until that is sorted out.',
  },
  banned: { code: 'forbidden', message: 'This account was closed for breaking the rules.' },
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

/** The draft that was meant is not the one that is stored any more. */
export function failAsStale() {
  return fail(FAILURES.stale.code, FAILURES.stale.message);
}

type PublishDraftInput = {
  /** Read for its owner by the caller. What is published is the draft in it. */
  portfolio: PortfolioRow;
  slug: string;
  mode: PublishMode;
};

/**
 * Copies a stored draft into the public page. The one way anything goes live, whether a person pressed
 * the key or the page updates by itself. The caller refreshes the cached pages.
 */
export async function publishDraft({
  portfolio,
  slug,
  mode,
}: PublishDraftInput): Promise<ActionResult<{ slug: string; previousSlug: string | null }>> {
  // Publish only what reads cleanly in today's shape, so the public page can always render it.
  const draft = parseStoredPortfolio({
    content: portfolio.draftContent,
    templateId: portfolio.templateId,
    theme: portfolio.theme,
  });
  if (!draft) return fail('validation', 'This draft has a problem and cannot be published yet.');
  if (draft.content.basics.name.trim() === '') {
    return fail('validation', 'Add your name before you publish. It is the title of your page.');
  }

  const { isPremium } = await getAccess(portfolio.userId);
  const snapshot = toPublishable(draft, await listOffTemplateIds(), isPremium);
  const { name } = getTemplate(snapshot.templateId);
  if (IS_PREMIUM_ON && isPremiumTemplate(snapshot.templateId) && !isPremium) {
    return fail('premiumNeeded', `${name} is a premium template. Publishing it needs a pass.`);
  }
  // A page that is live in it already goes on as before: there is no pass its owner could get.
  const isLiveInIt =
    portfolio.status === 'published' && portfolio.publishedSnapshot?.templateId === snapshot.templateId;
  if (isComingSoon(snapshot.templateId, isPremium) && !isLiveInIt) {
    return fail('forbidden', `${name} is coming soon. Pick another template to go live.`);
  }

  const result = await publishPortfolio(db, {
    mode,
    userId: portfolio.userId,
    portfolioId: portfolio.id,
    slug,
    snapshot,
    draftUpdatedAt: portfolio.updatedAt,
    holdDays: SLUG_HOLD_DAYS,
    maxChanges: SLUG_CHANGES_PER_WINDOW,
    maxReleases: SLUG_RELEASES_PER_WINDOW,
    changeWindowDays: SLUG_CHANGE_WINDOW_DAYS,
  });
  if (result.ok) return ok({ slug: result.slug, previousSlug: result.previousSlug });
  if (result.reason === 'notFound') return fail('notFound', 'This portfolio no longer exists.');
  const failure = FAILURES[result.reason];
  return fail(failure.code, failure.message);
}
