import 'server-only';

import { createPortfolioWithinLimit } from '@folix/db';
import { DEFAULT_THEME, type PortfolioContent, type TemplateId } from '@folix/schema';
import { headers } from 'next/headers';

import { IS_PREMIUM_ON } from '@/config/premium';
import { type ActionResult, fail, ok } from '@/lib/action-result';
import { auth } from '@/server/auth/auth';
import { db } from '@/server/db';
import { getAccess } from '@/server/premium/access';
import { limitAction } from '@/server/rate-limit/limit-action';
import { listClosedTemplateIds } from '@/server/templates/template-availability';

type CreateFromContentInput = {
  user: { id: string; name: string };
  /** The new portfolio's id, made in the browser so a retried request creates only one. */
  portfolioId: string;
  templateId: TemplateId;
  /** Already checked by the caller. */
  content: PortfolioContent;
};

/**
 * The last step of every intake path: stores the new portfolio, within the limit. The caller
 * has signed the person in and validated the input.
 */
export async function createFromContent({
  user,
  portfolioId,
  templateId,
  content,
}: CreateFromContentInput): Promise<ActionResult<{ portfolioId: string }>> {
  const overuse = await limitAction('createPortfolio', user.id);
  if (overuse) return overuse;
  const { isPremium, limits } = await getAccess(user.id);
  if ((await listClosedTemplateIds(isPremium)).includes(templateId)) {
    return fail('validation', 'That template cannot be picked now. Pick another one.');
  }

  const result = await createPortfolioWithinLimit(db, {
    userId: user.id,
    portfolioId,
    maxPerUser: limits.portfolios,
    templateId,
    theme: DEFAULT_THEME,
    content,
  });
  if (!result.ok) {
    return fail(
      isPremium || !IS_PREMIUM_ON ? 'limitReached' : 'premiumNeeded',
      `You already have ${limits.portfolios} portfolios. Delete one to make another.`,
    );
  }

  // Accounts made by email sign-in have no name yet. Use the one they just gave us.
  if (user.name.trim() === '') {
    try {
      await auth.api.updateUser({ headers: await headers(), body: { name: content.basics.name.trim() } });
    } catch (error) {
      // Optional: the portfolio exists either way. The name can be set in settings.
      console.error('[intake] could not set the account name', error);
    }
  }

  return ok({ portfolioId: result.portfolioId });
}
