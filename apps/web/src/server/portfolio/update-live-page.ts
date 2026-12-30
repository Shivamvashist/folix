import 'server-only';

import { findPortfolioForUser } from '@folix/db';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { db } from '@/server/db';
import { expirePublicPages } from '@/server/portfolio/public-cache';
import { failAsStale, publishDraft } from '@/server/portfolio/publish-draft';

type UpdateLivePageInput = {
  userId: string;
  portfolioId: string;
  /** Nobody pressed anything: it happens only while the owner has it switched on. */
  isAutomatic: boolean;
  /** ISO time of the version that is meant. Without it, whatever is saved goes live. */
  baseUpdatedAt?: string;
};

/**
 * Brings a live page up to date with its saved draft, at the address it has. Never makes a page public:
 * one that is unpublished or taken down stays that way.
 */
export async function updateLivePage({
  userId,
  portfolioId,
  isAutomatic,
  baseUpdatedAt,
}: UpdateLivePageInput): Promise<ActionResult<{ slug: string }>> {
  const portfolio = await findPortfolioForUser(db, userId, portfolioId);
  if (!portfolio) return fail('notFound', 'This portfolio no longer exists.');
  if (!portfolio.slug) return fail('conflict', 'Publish this page once first.');
  if (baseUpdatedAt && portfolio.updatedAt.toISOString() !== baseUpdatedAt) return failAsStale();

  const mode = isAutomatic ? 'automatic' : 'update';
  const result = await publishDraft({ portfolio, slug: portfolio.slug, mode });
  if (!result.ok) return result;
  expirePublicPages(portfolio.id, [result.data.slug]);
  return ok({ slug: result.data.slug });
}
