'use server';

import { findPortfolioIdBySlug, findSlugRedirect, REPORT_REASONS, takeDownPortfolio } from '@folix/db';
import { normalizeSlug } from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { findAdmin } from '@/server/auth/admin';
import { db } from '@/server/db';
import { refreshPublicPages } from '@/server/portfolio/public-cache';

const inputSchema = z.strictObject({
  /** A reported page is named by its id. One named in an email has only its address. */
  target: z.union([
    z.strictObject({ portfolioId: z.uuid() }),
    z.strictObject({ slug: z.string().min(1).max(100) }),
  ]),
  reason: z.enum(REPORT_REASONS),
});

/** The page an address leads to, also when it has moved since someone wrote to us about it. */
async function findPageAt(address: string): Promise<string | null> {
  const slug = normalizeSlug(address);
  return (await findPortfolioIdBySlug(db, slug)) ?? (await findSlugRedirect(db, slug))?.portfolioId ?? null;
}

/**
 * Takes a page offline at once and closes its reports. The owner keeps their draft, sees why,
 * and cannot publish it again until an admin allows it. Admins only.
 */
export async function takeDownAction(input: unknown): Promise<ActionResult> {
  const admin = await findAdmin();
  if (!admin) return fail('forbidden', 'Only admins can take pages down.');
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'Enter an address and choose a reason.');

  const { target, reason } = parsed.data;
  const portfolioId = 'slug' in target ? await findPageAt(target.slug) : target.portfolioId;
  if (!portfolioId) return fail('notFound', 'There is no page at that address.');

  const result = await takeDownPortfolio(db, {
    portfolioId,
    reason,
    by: { via: 'app', actor: admin.id, note: '' },
  });
  if (!result) return fail('notFound', 'That page no longer exists.');
  refreshPublicPages(portfolioId, [result.slug]);
  console.warn('[moderation] page taken down', { portfolioId, reason, adminId: admin.id });
  return ok();
}
