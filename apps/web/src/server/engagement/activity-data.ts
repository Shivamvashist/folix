import 'server-only';

import { listDailyMessages, listDailyViews, listTotalViews } from '@folix/db';
import { cache } from 'react';

import { ACTIVITY_DAYS } from '@/lib/activity';
import { getPageState, type PageState } from '@/lib/page-state';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';

export type PageActivity = {
  id: string;
  label: string;
  slug: string | null;
  state: PageState;
  totalViews: number;
  /** Per day, oldest first, `ACTIVITY_DAYS` long. */
  views: number[];
  messages: number[];
};

export type Activity = {
  /** The days, `YYYY-MM-DD` in UTC, oldest first. The last one is today. */
  days: string[];
  pages: PageActivity[];
};

function getDays(): string[] {
  const now = new Date();
  return Array.from({ length: ACTIVITY_DAYS }, (_, index) =>
    new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (ACTIVITY_DAYS - 1 - index)),
    )
      .toISOString()
      .slice(0, 10),
  );
}

/** What happened on the signed-in user's pages: visits and messages per day, and visits of all time. */
export const getMyActivity = cache(async (): Promise<Activity> => {
  const user = await requireUser();
  const days = getDays();
  const firstDay = days[0] ?? '';
  const [portfolios, views, messages, totals] = await Promise.all([
    listMyPortfolios(),
    listDailyViews(db, user.id, firstDay),
    listDailyMessages(db, user.id, firstDay),
    listTotalViews(db, user.id),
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
});
