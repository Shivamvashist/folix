'use server';

import { unpublishPortfolio } from '@folix/db';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { refreshPublicPages } from '@/server/portfolio/public-cache';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({ portfolioId: z.uuid() });

/** Takes the public page down. The draft and the address are kept. */
export async function unpublishPortfolioAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That portfolio is not valid.');

  const result = await unpublishPortfolio(db, user.id, parsed.data.portfolioId);
  if (!result) return fail('notFound', 'This page is not public any more. Reload to see the latest.');
  refreshPublicPages(parsed.data.portfolioId, [result.slug]);
  return ok();
}
