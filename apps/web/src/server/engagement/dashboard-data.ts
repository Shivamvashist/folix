import 'server-only';

import {
  countUnreadMessages,
  type InboxMessage,
  listDailyViews,
  listMessages,
  listPortfoliosByUser,
  listTotalViews,
} from '@folix/db';
import type { MessageStatus } from '@folix/schema';

import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';

/** Days shown in the chart, and compared against the same number of days before them. */
export const CHART_DAYS = 30;

export type DashboardPage = {
  id: string;
  label: string;
  slug: string | null;
  isPublished: boolean;
  totalViews: number;
  /** Visits per day, oldest first, `CHART_DAYS` long. */
  daily: number[];
  previousPeriodViews: number;
};

export type DashboardMessage = Omit<InboxMessage, 'createdAt'> & {
  createdAt: string;
  status: MessageStatus;
};

export type DashboardData = {
  /** The chart's days, `YYYY-MM-DD`, oldest first. */
  days: string[];
  pages: DashboardPage[];
  unreadCount: number;
  inbox: DashboardMessage[];
  archived: DashboardMessage[];
};

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysBack(count: number): string[] {
  const today = new Date();
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    day.setUTCDate(day.getUTCDate() - (count - 1 - index));
    return toDay(day);
  });
}

function toPlain(message: InboxMessage): DashboardMessage {
  return { ...message, createdAt: message.createdAt.toISOString() };
}

/**
 * Everything the Dashboard shows, for the signed-in user only: visits per page (the last 30
 * days by day, the 30 before as one number, and all time) and their messages.
 */
export async function getDashboardData(): Promise<DashboardData> {
  const user = await requireUser();
  const periods = daysBack(CHART_DAYS * 2);
  const days = periods.slice(CHART_DAYS);
  const firstDay = periods[0] ?? toDay(new Date());

  const [portfolios, daily, totals, unreadCount, inbox, archived] = await Promise.all([
    listPortfoliosByUser(db, user.id),
    listDailyViews(db, user.id, firstDay),
    listTotalViews(db, user.id),
    countUnreadMessages(db, user.id),
    listMessages(db, user.id, 'inbox'),
    listMessages(db, user.id, 'archived', 50),
  ]);

  const pages = portfolios.map((portfolio): DashboardPage => {
    const byDay = new Map(
      daily.filter((row) => row.portfolioId === portfolio.id).map((row) => [row.day, row.views]),
    );
    const previous = periods.slice(0, CHART_DAYS).reduce((sum, day) => sum + (byDay.get(day) ?? 0), 0);
    return {
      id: portfolio.id,
      label: portfolio.name?.trim() || portfolio.slug || 'Untitled portfolio',
      slug: portfolio.slug,
      isPublished: portfolio.status === 'published',
      totalViews: totals.find((row) => row.portfolioId === portfolio.id)?.views ?? 0,
      daily: days.map((day) => byDay.get(day) ?? 0),
      previousPeriodViews: previous,
    };
  });

  return {
    days,
    pages,
    unreadCount,
    inbox: inbox.map(toPlain),
    archived: archived.map(toPlain),
  };
}
