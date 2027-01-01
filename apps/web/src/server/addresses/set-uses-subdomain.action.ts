'use server';

import { setUsesSubdomain } from '@folix/db';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { PAGES_DOMAIN } from '@/server/addresses/hosts';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { refreshPublicPages } from '@/server/portfolio/public-cache';
import { getAccess } from '@/server/premium/access';
import { refuseWithoutPass } from '@/server/premium/refuse-without-pass';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({ portfolioId: z.uuid(), usesSubdomain: z.boolean() });

/** Shows the page at a subdomain of ours too, or stops that. The free address always stays. */
export async function setUsesSubdomainAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That setting is not valid.');
  const { portfolioId, usesSubdomain } = parsed.data;
  if (usesSubdomain) {
    if (!PAGES_DOMAIN) return fail('conflict', 'These addresses are not open yet.');
    if (!(await getAccess(user.id)).isPremium) return refuseWithoutPass('This address needs a pass.');
  }
  const result = await setUsesSubdomain(db, user.id, portfolioId, usesSubdomain);
  if (!result) return fail('notFound', 'This portfolio no longer exists.');
  refreshPublicPages(portfolioId, [result.slug]);
  return ok();
}
