'use server';

import { setHidesBadge } from '@folix/db';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { refreshPublicPages } from '@/server/portfolio/public-cache';
import { getAccess } from '@/server/premium/access';
import { refuseWithoutPass } from '@/server/premium/refuse-without-pass';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({ portfolioId: z.uuid(), hidesBadge: z.boolean() });

/** Leaves out "Made with Folix" under the public page, or brings it back. Takes effect at once. */
export async function setHidesBadgeAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That setting is not valid.');
  const { portfolioId, hidesBadge } = parsed.data;
  if (hidesBadge && !(await getAccess(user.id)).isPremium) {
    return refuseWithoutPass('Leaving out "Made with Folix" needs a pass.');
  }

  const result = await setHidesBadge(db, user.id, portfolioId, hidesBadge);
  if (!result) return fail('notFound', 'This portfolio no longer exists.');
  refreshPublicPages(portfolioId, [result.slug]);
  return ok();
}
