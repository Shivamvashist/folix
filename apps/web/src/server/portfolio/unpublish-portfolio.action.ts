'use server';

import { unpublishPortfolio } from '@folix/db';
import { updateTag } from 'next/cache';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { getPortfolioTag } from '@/server/portfolio/portfolio-data';

const inputSchema = z.strictObject({ portfolioId: z.uuid() });

/** Takes the public page down. The draft and the address are kept. */
export async function unpublishPortfolioAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That portfolio is not valid.');

  const result = await unpublishPortfolio(db, user.id, parsed.data.portfolioId);
  if (!result) return fail('notFound', 'This portfolio no longer exists.');
  if (result.slug) updateTag(getPortfolioTag(result.slug));
  return ok();
}
