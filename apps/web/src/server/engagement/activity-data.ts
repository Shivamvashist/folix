import 'server-only';

import { listDailyMessages, listDailyViews, listPortfoliosByUser, listTotalViews } from '@folix/db';

import { toActivityDays } from '@/lib/activity';
import { getPageState, type PageState } from '@/lib/page-state';
import { db } from '@/server/db';

export type PageActivity = {
  id: string;
  label: string;
  slug: string | null;
  state: PageState;
  totalViews: number;
  /** Per day, oldest first, as many as `days` has. */
  views: number[];
  messages: number[];
};

export type Activity = {
  /** The days, `YYYY-MM-DD` in UTC, oldest first. The last one is today. */
  days: string[];
  pages: PageActivity[];
};

function getDays(total: number): string[] {
  const now = new Date();
  return Array.from({ length: total }, (_, index) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (total - 1 - index)))
      .toISOString()
      .slice(0, 10),
  );
}

/**
 * What happened on the pages of the signed-in account `userId`: visits and messages per day, and visits
 * of all time. `range` is how far back the account may look, in days.
 */
export async function readActivity(userId: string, range: number): Promise<Activity> {
  const days = getDays(toActivityDays(range));
  const firstDay = days[0] ?? '';
  const [portfolios, views, messages, totals] = await Promise.all([
    listPortfoliosByUser(db, userId),
    listDailyViews(db, userId, firstDay),
    listDailyMessages(db, userId, firstDay),
    listTotalViews(db, userId),
  ]);

  const viewsAt = new Map(views.map((row) => [`${row.portfolioId} ${row.day}`, row.views]));
  const messagesAt = new Map(messages.map((row) => [`${row.portfolioId} ${row.day}`, row.messages]));
  const pages = portfolios.map((portfolio): PageActivity => ({
    id: portfolio.id,
    label: portfolio.name?.trim() || portfolio.slug || 'Untitled portfolio',
    slug: portfolio.slug,
    state: getPageState(portfolio),
    totalViews: totals.find((row) => row.portfolioId === portfolio.id)?.views ?? 0,
    views: days.map((day) => viewsAt.get(`${portfolio.id} ${day}`) ?? 0),
    messages: days.map((day) => messagesAt.get(`${portfolio.id} ${day}`) ?? 0),
  }));
  return { days, pages };
}
