import 'server-only';

import { isHostnameLive } from '@folix/db';

import { CAN_CONNECT_DOMAINS } from '@/server/addresses/hosts';
import { dropDomain } from '@/server/addresses/vercel-domains';
import { db } from '@/server/db';

/**
 * Tells the host that we no longer answer for a domain, after it has left its page. Not when another page has
 * it by now, and only for a domain we had added (`isHeld`): another name may be in the project for reasons of
 * our own. What goes wrong here harms nobody: without a page behind it, the domain shows that there is none.
 */
export async function releaseDomain(hostname: string): Promise<void> {
  if (!CAN_CONNECT_DOMAINS) return;
  try {
    if (await isHostnameLive(db, hostname)) return;
    await Promise.all([dropDomain(hostname), dropDomain(`www.${hostname}`)]);
  } catch (error) {
    console.error('[domains] a domain could not be let go', error);
  }
}
