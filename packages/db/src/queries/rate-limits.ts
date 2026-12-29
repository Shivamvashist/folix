import { sql } from 'drizzle-orm';

import type { Database } from '../client';
import { rateLimits } from '../schema/rate-limits';

export type RateLimitResult = {
  isAllowed: boolean;
  /** Seconds until the count starts again. */
  retryAfterSeconds: number;
};

/**
 * Counts one use of `key` and says whether it is still within `max` per `windowSeconds`. Counting
 * and checking are one statement, so requests that arrive together on different servers cannot
 * pass the limit between them. The window starts with the first use and does not move.
 */
export async function consumeRateLimit(
  db: Database,
  input: { key: string; max: number; windowSeconds: number },
): Promise<RateLimitResult> {
  const nextReset = sql`now() + make_interval(secs => ${input.windowSeconds}::int)`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key: input.key, count: 1, resetAt: nextReset })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        // Counting stops one past the limit: more says nothing new.
        count: sql`case when ${rateLimits.resetAt} <= now() then 1 else least(${rateLimits.count}, ${input.max}::int) + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} <= now() then ${nextReset} else ${rateLimits.resetAt} end`,
      },
    })
    .returning({
      count: rateLimits.count,
      retryAfterSeconds: sql<number>`greatest(1, ceil(extract(epoch from ${rateLimits.resetAt} - now())))::int`,
    });
  if (!row) throw new Error('A rate limit was not counted.');
  return { isAllowed: row.count <= input.max, retryAfterSeconds: row.retryAfterSeconds };
}
