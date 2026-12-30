import type { VisitArea, VisitSource } from '@folix/schema';
import type { FolixMetric } from '@folix/schema/admin';
import { getPreviousRange, type StatsRange } from '@folix/schema/admin-range';
import { type SQL, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { accounts, users } from '../schema/auth';
import { messages, portfolioViews } from '../schema/engagement';
import { portfolios, type PortfolioStatus } from '../schema/portfolios';
import { reports } from '../schema/reports';
import { dailyCounts, siteVisits, userDays } from '../schema/usage';

/** What the admin panel draws. Sums and counts only: nothing here says what anyone wrote. */

/** The first day of the step a day falls in. The step is one of three words, never text from outside. */
export function toStep(interval: StatsRange['interval'], day: SQL): SQL {
  const unit = { day: sql.raw(`'day'`), week: sql.raw(`'week'`), month: sql.raw(`'month'`) }[interval];
  return sql`date_trunc(${unit}, ${day}::timestamp)::date::text`;
}

/** From the first moment of a day to the last one of another, in UTC, so an index on the time is used. */
export function isWithin(column: unknown, from: string, to: string): SQL {
  return sql`${column} >= (${from}::date::timestamp at time zone 'utc')
    and ${column} < ((${to}::date + 1)::timestamp at time zone 'utc')`;
}

export type MetricRow = { metric: FolixMetric; bucket: string; isCurrent: boolean; total: number };

/** Every metric that can be added up, for a window and the one before it. */
export async function listMetrics(db: Database, range: StatsRange): Promise<MetricRow[]> {
  const { from: start } = getPreviousRange(range);
  const { from, to } = range;
  const { rows } = await db.execute<MetricRow>(sql`
    with counted as (
      select 'siteVisits' as metric, ${siteVisits.day} as day, ${siteVisits.visits} as total
      from ${siteVisits} where ${siteVisits.day} between ${start} and ${to}
      union all
      select case ${dailyCounts.name}
        when 'accountCreated' then 'signUps'
        when 'accountDeleted' then 'accountsDeleted'
        when 'pageCreated' then 'pagesCreated'
        when 'pagePublished' then 'pagesPublished'
        else 'pagesDeleted' end, ${dailyCounts.day}, ${dailyCounts.total}
      from ${dailyCounts} where ${dailyCounts.day} between ${start} and ${to}
      union all
      select 'pageViews', ${portfolioViews.day}, ${portfolioViews.views}
      from ${portfolioViews} where ${portfolioViews.day} between ${start} and ${to}
      union all
      select 'messages', (${messages.createdAt} at time zone 'utc')::date, 1
      from ${messages} where ${isWithin(messages.createdAt, start, to)}
      union all
      select 'reports', (${reports.createdAt} at time zone 'utc')::date, 1
      from ${reports} where ${isWithin(reports.createdAt, start, to)}
    )
    select metric, ${toStep(range.interval, sql`day`)} as bucket, day >= ${from}::date as "isCurrent",
      sum(total)::float8 as total
    from counted group by 1, 2, 3
  `);
  return rows;
}

/** How many different accounts were used. Cannot be added up: the same person comes on many days. */
export async function countActiveUsers(db: Database, range: StatsRange) {
  const previous = getPreviousRange(range);
  const [steps, totals] = await Promise.all([
    db.execute<{ bucket: string; total: number }>(sql`
      select ${toStep(range.interval, sql`${userDays.day}`)} as bucket, count(distinct ${userDays.userId})::int as total
      from ${userDays} where ${userDays.day} between ${range.from} and ${range.to} group by 1
    `),
    db.execute<{ value: number; previous: number }>(sql`
      select count(distinct ${userDays.userId}) filter (where ${userDays.day} >= ${range.from})::int as value,
        count(distinct ${userDays.userId}) filter (where ${userDays.day} < ${range.from})::int as previous
      from ${userDays} where ${userDays.day} between ${previous.from} and ${range.to}
    `),
  ]);
  return { steps: steps.rows, value: totals.rows[0]?.value ?? 0, previous: totals.rows[0]?.previous ?? 0 };
}

/** How things stand now, whatever the window. A page of a banned account cannot be visited, so it is not live. */
export async function getStanding(db: Database) {
  const [people, pages, reported] = await Promise.all([
    db.execute<{ users: number; banned: number }>(sql`
      select count(*)::int as users, count(${users.bannedAt})::int as banned from ${users}
    `),
    db.execute<{ status: PortfolioStatus; total: number }>(sql`
      select case when ${portfolios.status} = 'published' and ${users.bannedAt} is not null
        then 'unpublished' else ${portfolios.status} end as status, count(*)::int as total
      from ${portfolios} join ${users} on ${users.id} = ${portfolios.userId} group by 1
    `),
    db.execute<{ total: number }>(sql`
      select count(distinct ${reports.portfolioId})::int as total from ${reports} where ${reports.status} = 'open'
    `),
  ]);
  const countOf = (status: PortfolioStatus) => pages.rows.find((row) => row.status === status)?.total ?? 0;
  return {
    users: people.rows[0]?.users ?? 0,
    bannedUsers: people.rows[0]?.banned ?? 0,
    pages: {
      draft: countOf('draft'),
      live: countOf('published'),
      unpublished: countOf('unpublished'),
      takenDown: countOf('takenDown'),
    },
    reportedPages: reported.rows[0]?.total ?? 0,
  };
}

/** Where visits began and came from, how people signed up, and the pages that are seen most. */
export async function getBreakdowns(db: Database, { from, to }: StatsRange) {
  const [areas, sources, methods, topPages] = await Promise.all([
    db.execute<{ area: VisitArea; visits: number }>(sql`
      select ${siteVisits.area} as area, sum(${siteVisits.visits})::float8 as visits
      from ${siteVisits} where ${siteVisits.day} between ${from} and ${to} group by 1 order by 2 desc, 1
    `),
    db.execute<{ source: VisitSource; visits: number }>(sql`
      select ${siteVisits.source} as source, sum(${siteVisits.visits})::float8 as visits
      from ${siteVisits} where ${siteVisits.day} between ${from} and ${to} group by 1 order by 2 desc, 1
    `),
    // The first way somebody signed in. A sign-in link leaves no account of a provider behind.
    db.execute<{ method: string; users: number }>(sql`
      select coalesce((
        select ${accounts.providerId} from ${accounts} where ${accounts.userId} = ${users.id}
        order by ${accounts.createdAt} limit 1
      ), 'email') as method, count(*)::int as users
      from ${users} where ${isWithin(users.createdAt, from, to)} group by 1 order by 2 desc, 1
    `),
    db.execute<{ pageId: string; userId: string; slug: string; views: number }>(sql`
      select ${portfolios.id} as "pageId", ${portfolios.userId} as "userId", ${portfolios.slug} as slug,
        sum(${portfolioViews.views})::float8 as views
      from ${portfolioViews} join ${portfolios} on ${portfolios.id} = ${portfolioViews.portfolioId}
      where ${portfolioViews.day} between ${from} and ${to} and ${portfolios.slug} is not null
      group by 1, 2, 3 order by 4 desc, 3 limit 10
    `),
  ]);
  return {
    visitsByArea: areas.rows,
    visitsBySource: sources.rows,
    signUpMethods: methods.rows,
    topPages: topPages.rows,
  };
}
