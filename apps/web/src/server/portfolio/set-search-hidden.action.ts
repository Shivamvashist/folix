'use server';

import { setSearchHidden } from '@folix/db';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { refreshPublicPages } from '@/server/portfolio/public-cache';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({ portfolioId: z.uuid(), isSearchHidden: z.boolean() });

/**
 * Asks search engines to leave the page out (a `noindex` tag, and no sitemap entry), or lets
 * them list it again. The page itself stays public either way.
 */
export async function setSearchHiddenAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That setting is not valid.');

  const result = await setSearchHidden(db, user.id, parsed.data.portfolioId, parsed.data.isSearchHidden);
  if (!result) return fail('notFound', 'This portfolio no longer exists.');
  refreshPublicPages(parsed.data.portfolioId, [result.slug]);
  return ok();
}
