'use server';

import { endTakedown } from '@folix/db';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { findAdmin } from '@/server/auth/admin';
import { db } from '@/server/db';
import { refreshPublicPages } from '@/server/portfolio/public-cache';

const inputSchema = z.strictObject({
  portfolioId: z.uuid(),
  /** `live`: it was a mistake, show the same page again. `unpublished`: let the owner publish. */
  outcome: z.enum(['live', 'unpublished']),
});

/** Ends a takedown, one of two ways. Admins only. */
export async function endTakedownAction(input: unknown): Promise<ActionResult> {
  const admin = await findAdmin();
  if (!admin) return fail('forbidden', 'Only admins can do that.');
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That page is not valid.');

  const { portfolioId, outcome } = parsed.data;
  const result = await endTakedown(db, {
    portfolioId,
    outcome,
    by: { via: 'app', actor: admin.id, note: '' },
  });
  if (!result) return fail('notFound', 'That page is not taken down any more. Reload to see the latest.');
  refreshPublicPages(portfolioId, [result.slug]);
  console.warn('[moderation] takedown ended', { portfolioId, isLive: result.isLive, adminId: admin.id });
  return ok();
}
