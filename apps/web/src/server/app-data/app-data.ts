import 'server-only';

import { listPortfoliosByUser } from '@folix/db';

import type { AppData, Overview, Pulse } from '@/lib/app-data';
import { getOwnHosts } from '@/server/addresses/hosts';
import { type CurrentUser, getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { readActivity } from '@/server/engagement/activity-data';
import { readMessages, readUnreadCount } from '@/server/engagement/messages-data';
import { getAccess } from '@/server/premium/access';
import { listOffTemplateIds } from '@/server/templates/template-availability';

/** How many messages fit beside the chart on the dashboard. */
const LATEST_MESSAGES = 5;

/** For the signed-in `user`, whom the caller has looked up for this request. */
export async function readOverview(user: CurrentUser): Promise<Overview> {
  const [portfolios, offTemplates, { isPremium, endsAt }] = await Promise.all([
    listPortfoliosByUser(db, user.id),
    listOffTemplateIds(),
    getAccess(user.id),
  ]);
  const premiumEnd = endsAt ? new Date(endsAt) : null;
  return {
    firstName: user.name.trim().split(/\s+/)[0] ?? '',
    offTemplates,
    access: { isPremium, endsAt },
    portfolios: portfolios.map(({ usesSubdomain, ownHostname, ...portfolio }) => ({
      ...portfolio,
      ownHost: portfolio.slug
        ? (getOwnHosts({ slug: portfolio.slug, usesSubdomain, ownHostname, premiumEnd })[0] ?? null)
        : null,
      publishedAt: portfolio.publishedAt?.toISOString() ?? null,
      updatedAt: portfolio.updatedAt.toISOString(),
    })),
  };
}

/** For the signed-in `user`, whom the caller has looked up for this request. */
export async function readPulse(user: CurrentUser): Promise<Pulse> {
  const [activity, unread, latest] = await Promise.all([
    getAccess(user.id).then(({ limits }) => readActivity(user.id, limits.statsDays)),
    readUnreadCount(user.id),
    readMessages(user.id, { view: 'inbox' }, undefined, LATEST_MESSAGES),
  ]);
  return { activity, unread, latest: latest.messages };
}

/** Everything the tabs show, or null when nobody is signed in: the page then leads to the sign-in screen. */
export async function loadAppData(): Promise<AppData | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const [overview, pulse, inbox] = await Promise.all([
    readOverview(user),
    readPulse(user),
    readMessages(user.id, { view: 'inbox' }),
  ]);
  return { overview, pulse, inbox };
}
