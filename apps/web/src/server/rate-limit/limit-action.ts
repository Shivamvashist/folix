import 'server-only';

import { fail } from '@/lib/action-result';
import { checkRateLimit, type RateLimitName } from '@/server/rate-limit/rate-limit';

/**
 * Counts one use by a signed-in account. Null while it is within the limit, otherwise the answer to give
 * back. A person never meets these: they stop a script that runs with somebody's session.
 */
export async function limitAction(name: RateLimitName, userId: string) {
  const { isAllowed, retryAfterSeconds } = await checkRateLimit(name, userId);
  if (isAllowed) return null;
  const minutes = Math.ceil(retryAfterSeconds / 60);
  const wait = minutes <= 1 ? 'in a minute' : minutes < 90 ? `in ${minutes} minutes` : 'tomorrow';
  return fail('rateLimited', `That was a lot at once. Try again ${wait}.`);
}
