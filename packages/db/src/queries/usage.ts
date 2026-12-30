import type { VisitArea, VisitSource } from '@folix/schema';
import { sql } from 'drizzle-orm';

import type { Database } from '../client';
import { siteVisits, userDays } from '../schema/usage';

/** Counts one visit to Folix itself. Nothing about the visitor is kept. */
export async function recordSiteVisit(db: Database, area: VisitArea, source: VisitSource): Promise<void> {
  await db
    .insert(siteVisits)
    .values({ day: sql`(now() at time zone 'utc')::date`, area, source, visits: 1 })
    .onConflictDoUpdate({
      target: [siteVisits.day, siteVisits.area, siteVisits.source],
      set: { visits: sql`${siteVisits.visits} + 1` },
    });
}

/** Notes that an account was used today. */
export async function recordUserDay(db: Database, userId: string): Promise<void> {
  await db
    .insert(userDays)
    .values({ userId, day: sql`(now() at time zone 'utc')::date` })
    .onConflictDoNothing();
}
