import { countWaitlist } from '@folix/db';
import { cacheLife } from 'next/cache';

import { db } from '@/server/db';

/**
 * How many people are on the waitlist, for the counter on its page. It never reads the request, so it is
 * served as a file that is made anew at most once a minute: a crowd, or a script that asks a thousand
 * times with a thousand different addresses, does not reach the database.
 */
export async function GET(): Promise<Response> {
  return Response.json({ count: await readCount() });
}

/** Null when it could not be counted. The page then shows no number, and never a wrong one. */
async function readCount(): Promise<number | null> {
  'use cache';
  // After five quiet minutes the next visitor waits for a fresh number, and does not see an old one.
  cacheLife({ stale: 60, revalidate: 60, expire: 300 });
  try {
    return await countWaitlist(db);
  } catch (error) {
    console.error('[waitlist] could not count', error instanceof Error ? error.name : 'unknown');
    return null;
  }
}
