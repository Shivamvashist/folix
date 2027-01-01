'use server';

import { removeDomain } from '@folix/db';
import { after } from 'next/server';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { releaseDomain } from '@/server/addresses/release-domain';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { findMyPortfolio } from '@/server/portfolio/portfolio-data';
import { expireHost, refreshPublicPages } from '@/server/portfolio/public-cache';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({ portfolioId: z.uuid() });

/** Takes somebody's own domain off their page. Needs no pass: leaving is always possible. */
export async function disconnectDomainAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That portfolio is not valid.');
  const { portfolioId } = parsed.data;
  const portfolio = await findMyPortfolio(portfolioId);
  if (!portfolio) return fail('notFound', 'This portfolio no longer exists.');

  const domain = await removeDomain(db, user.id, portfolioId);
  if (domain?.status === 'live') {
    refreshPublicPages(portfolioId, [portfolio.slug]);
    expireHost(domain.hostname);
    after(() => releaseDomain(domain.hostname));
  }
  return ok();
}
