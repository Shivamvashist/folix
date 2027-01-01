'use server';

import { deletePortfolio, findDomain } from '@folix/db';
import { SLUG_HOLD_DAYS } from '@folix/schema';
import { after } from 'next/server';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { releaseDomain } from '@/server/addresses/release-domain';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { expireHost, refreshPublicPages } from '@/server/portfolio/public-cache';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({ portfolioId: z.uuid() });

/**
 * Deletes a portfolio and takes its public page down. This cannot be undone. Its address is
 * held for 30 days so nobody else can take it over straight away. A page that was taken down stays
 * until an admin has dealt with it.
 */
export async function deletePortfolioAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That portfolio is not valid.');

  const domain = await findDomain(db, user.id, parsed.data.portfolioId);
  const result = await deletePortfolio(db, user.id, parsed.data.portfolioId, SLUG_HOLD_DAYS);
  if (result.ok) {
    refreshPublicPages(parsed.data.portfolioId, [result.slug]);
    if (domain?.status === 'live') {
      expireHost(domain.hostname);
      after(() => releaseDomain(domain.hostname));
    }
  } else if (result.reason === 'takenDown') {
    return fail('forbidden', 'This page was taken down, so it cannot be deleted on its own.');
  }
  // Already gone is what was asked for: the first reply may have been lost.
  return ok();
}
