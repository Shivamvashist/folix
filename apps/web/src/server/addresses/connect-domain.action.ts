'use server';

import { askForDomain } from '@folix/db';
import { DOMAIN_INPUT_MAX_LENGTH } from '@folix/schema';
import { after } from 'next/server';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import type { DomainState } from '@/lib/domain-state';
import { checkDomain, toUnseen } from '@/server/addresses/check-domain';
import { CAN_CONNECT_DOMAINS } from '@/server/addresses/hosts';
import { readName } from '@/server/addresses/read-name';
import { releaseDomain } from '@/server/addresses/release-domain';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { expireHost, refreshPublicPages } from '@/server/portfolio/public-cache';
import { getAccess } from '@/server/premium/access';
import { refuseWithoutPass } from '@/server/premium/refuse-without-pass';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({
  portfolioId: z.uuid(),
  domain: z.string().max(DOMAIN_INPUT_MAX_LENGTH),
});

/**
 * Notes the domain somebody wants for a portfolio and answers with the lines to add where they bought it. It
 * shows the page only after `checkDomain` has seen them.
 */
export async function connectDomainAction(input: unknown): Promise<ActionResult<DomainState>> {
  const user = await requireUser();
  const overuse = await limitAction('connectDomain', user.id);
  if (overuse) return overuse;
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'Write the domain like shivam.com.');
  const { portfolioId, domain } = parsed.data;
  if (!CAN_CONNECT_DOMAINS) return fail('conflict', 'Own domains are not open yet.');
  if (!(await getAccess(user.id)).isPremium) return refuseWithoutPass('Your own domain needs a pass.');

  const read = readName(domain);
  if (!read.ok) return fail('validation', read.problem);
  const { hostname } = read.name;
  const asked = await askForDomain(db, user.id, portfolioId, hostname);
  if (!asked) return fail('notFound', 'This portfolio no longer exists.');

  const { previous, slug } = asked;
  const isSame = previous?.hostname === hostname;
  if (previous?.isHeld && !isSame) {
    refreshPublicPages(portfolioId, [slug]);
    expireHost(previous.hostname);
    after(() => releaseDomain(previous.hostname));
  }
  try {
    const state = await checkDomain({ userId: user.id, portfolioId });
    return state
      ? ok(state)
      : fail('conflict', 'This domain was changed in another window. Reload the page.');
  } catch (error) {
    // It is noted, and the window looks again by itself in a moment.
    console.error('[domains] a new domain could not be checked', { portfolioId, error });
    return ok(toUnseen({ hostname, status: isSame ? previous.status : 'pending' }));
  }
}
