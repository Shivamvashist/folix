import type { VisitArea, VisitorNovelty, VisitSource } from '@folix/schema';
import { sql } from 'drizzle-orm';

import type { Database } from '../client';
import { siteVisits, userDays } from '../schema/usage';

export type SiteVisit = {
  area: VisitArea;
  source: VisitSource;
  /** What the visitor is new for, or null when they were counted today already. */
  novelty: VisitorNovelty | null;
};

/** Counts one visit to Folix itself. Nothing about the visitor is kept. */
export async function recordSiteVisit(db: Database, { area, source, novelty }: SiteVisit): Promise<void> {
  const counts = {
    visits: 1,
    dayVisitors: novelty === null ? 0 : 1,
    monthVisitors: novelty === 'month' || novelty === 'ever' ? 1 : 0,
    firstVisitors: novelty === 'ever' ? 1 : 0,
  };
  await db
    .insert(siteVisits)
    .values({ day: sql`(now() at time zone 'utc')::date`, area, source, ...counts })
    .onConflictDoUpdate({
      target: [siteVisits.day, siteVisits.area, siteVisits.source],
      set: {
        visits: sql`${siteVisits.visits} + 1`,
        dayVisitors: sql`${siteVisits.dayVisitors} + ${counts.dayVisitors}`,
        monthVisitors: sql`${siteVisits.monthVisitors} + ${counts.monthVisitors}`,
        firstVisitors: sql`${siteVisits.firstVisitors} + ${counts.firstVisitors}`,
      },
    });
}

/** Notes that an account was used today. */
export async function recordUserDay(db: Database, userId: string): Promise<void> {
  await db
    .insert(userDays)
    .values({ userId, day: sql`(now() at time zone 'utc')::date` })
    .onConflictDoNothing();
}
