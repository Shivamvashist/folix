import { count, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { waitlist } from '../schema/waitlist';

export type WaitlistEntry = {
  name: string;
  /** In small letters. */
  email: string;
  /** In rupees. Null when the question was not answered. */
  monthlyPriceInr: number | null;
  feedback: string | null;
};

/**
 * Puts somebody on the waitlist. Somebody who is on it already can add what they left out, but nothing
 * they said before changes: anyone can type anyone's address. Says nothing about which of the two it
 * was, so the form cannot be used to find out who is on the list.
 */
export async function joinWaitlist(db: Database, entry: WaitlistEntry): Promise<void> {
  await db
    .insert(waitlist)
    .values(entry)
    .onConflictDoUpdate({
      target: waitlist.email,
      set: {
        monthlyPriceInr: sql`coalesce(${waitlist.monthlyPriceInr}, excluded.monthly_price_inr)`,
        feedback: sql`coalesce(${waitlist.feedback}, excluded.feedback)`,
      },
    });
}

/** How many people are on the waitlist. */
export async function countWaitlist(db: Database): Promise<number> {
  const [row] = await db.select({ total: count() }).from(waitlist);
  return row?.total ?? 0;
}
