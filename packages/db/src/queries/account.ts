import { and, desc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { accounts, sessions, type UserRole, users, verifications } from '../schema/auth';
import { messages, portfolioViews } from '../schema/engagement';
import { portfolios } from '../schema/portfolios';
import { customDomains } from '../schema/custom-domains';
import { premiumEvents, premiumPasses } from '../schema/premium';
import { slugHistory } from '../schema/slug-history';
import { userDays } from '../schema/usage';
import { daysFromNow } from './slugs';

/** Storage for the account as a whole: its role, a copy of everything in it, and its end. */

export async function findUserRole(db: Database, userId: string): Promise<UserRole | null> {
  const [row] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId));
  return row?.role ?? null;
}

/** How many sessions of the account still work, the one asking included. */
export async function countActiveSessions(db: Database, userId: string): Promise<number> {
  return db.$count(sessions, and(eq(sessions.userId, userId), gt(sessions.expiresAt, sql`now()`)));
}

/**
 * Deletes an account and everything in it: portfolios, visit counts, messages, reports about its
 * pages, sessions and sign-in links cascade or are removed here, in one transaction.
 *
 * What stays is each address, on hold for `holdDays` with no link to a person, so nobody can take
 * it over and pose as them. Returns the pages to refresh, or null when the account is already
 * gone, so asking twice is safe.
 */
export async function deleteAccount(
  db: Database,
  userId: string,
  holdDays: number,
): Promise<{ portfolioId: string; slug: string | null }[] | null> {
  return db.transaction(async (tx) => {
    // Locked first, as creating a portfolio does, so none can be added while this runs.
    const [user] = await tx
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId))
      .for('update');
    if (!user) return null;

    const pages = await tx
      .select({ portfolioId: portfolios.id, slug: portfolios.slug })
      .from(portfolios)
      .where(eq(portfolios.userId, userId))
      .for('update');
    const slugs = pages.flatMap((page) => (page.slug ? [page.slug] : []));
    if (slugs.length > 0) {
      await tx.insert(slugHistory).values(slugs.map((slug) => ({ slug, holdUntil: daysFromNow(holdDays) })));
    }
    // Holds that have run out serve nobody: this account's, and any left by earlier deletions.
    await tx
      .delete(slugHistory)
      .where(
        and(
          or(eq(slugHistory.userId, userId), isNull(slugHistory.userId)),
          lte(slugHistory.holdUntil, sql`now()`),
        ),
      );
    // Unused sign-in links hold the email address and have no key to the user. They keep it as
    // it was typed, which may be in capitals.
    await tx
      .delete(verifications)
      .where(
        sql`position(${`"email":${JSON.stringify(user.email)}`.toLowerCase()} in lower(${verifications.value})) > 0`,
      );
    await tx.delete(users).where(eq(users.id, userId));
    return pages;
  });
}

/** The most messages one download includes, newest first. */
const EXPORT_MESSAGE_LIMIT = 10_000;

/**
 * Everything stored about an account, for its owner to download. Never includes anything that
 * could be used to sign in (session tokens, provider tokens), or a visitor's hashed address.
 */
export async function getAccountExport(db: Database, userId: string) {
  const [user] = await db
    .select({
      name: users.name,
      email: users.email,
      image: users.image,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.id, userId));
  if (!user) return null;

  const [signInMethods, activeSessions, ownPortfolios, addressHistory, daysUsed, passes, interest] =
    await Promise.all([
      db
        .select({ provider: accounts.providerId, connectedAt: accounts.createdAt })
        .from(accounts)
        .where(eq(accounts.userId, userId)),
      db
        .select({
          startedAt: sessions.createdAt,
          expiresAt: sessions.expiresAt,
          networkAddress: sessions.ipAddress,
          browser: sessions.userAgent,
        })
        .from(sessions)
        .where(eq(sessions.userId, userId))
        .orderBy(desc(sessions.createdAt)),
      db
        .select({
          id: portfolios.id,
          address: portfolios.slug,
          status: portfolios.status,
          template: portfolios.templateId,
          theme: portfolios.theme,
          draft: portfolios.draftContent,
          published: portfolios.publishedSnapshot,
          publishedAt: portfolios.publishedAt,
          takenDownAt: portfolios.takenDownAt,
          takedownReason: portfolios.takedownReason,
          isSearchHidden: portfolios.isSearchHidden,
          acceptsMessages: portfolios.acceptsMessages,
          autoPublishes: portfolios.autoPublishes,
          hidesBadge: portfolios.hidesBadge,
          usesSubdomain: portfolios.usesSubdomain,
          ownDomain: customDomains.hostname,
          createdAt: portfolios.createdAt,
          updatedAt: portfolios.updatedAt,
        })
        .from(portfolios)
        .leftJoin(customDomains, eq(customDomains.portfolioId, portfolios.id))
        .where(eq(portfolios.userId, userId))
        .orderBy(portfolios.createdAt),
      db
        .select({
          address: slugHistory.slug,
          releasedAt: slugHistory.releasedAt,
          heldUntil: slugHistory.holdUntil,
        })
        .from(slugHistory)
        .where(eq(slugHistory.userId, userId))
        .orderBy(slugHistory.releasedAt),
      db
        .select({ day: userDays.day })
        .from(userDays)
        .where(eq(userDays.userId, userId))
        .orderBy(userDays.day),
      db
        .select({
          pass: premiumPasses.pass,
          source: premiumPasses.source,
          startsAt: premiumPasses.startsAt,
          endsAt: premiumPasses.endsAt,
          endedEarlyAt: premiumPasses.endedEarlyAt,
        })
        .from(premiumPasses)
        .where(eq(premiumPasses.userId, userId))
        .orderBy(premiumPasses.startsAt),
      db
        .select({
          feature: premiumEvents.feature,
          place: premiumEvents.place,
          step: premiumEvents.step,
          detail: premiumEvents.detail,
          at: premiumEvents.at,
        })
        .from(premiumEvents)
        .where(eq(premiumEvents.userId, userId))
        .orderBy(premiumEvents.at),
    ]);

  const ids = ownPortfolios.map((portfolio) => portfolio.id);
  const [visits, received] =
    ids.length === 0
      ? [[], []]
      : await Promise.all([
          db
            .select({
              portfolioId: portfolioViews.portfolioId,
              day: portfolioViews.day,
              visits: portfolioViews.views,
            })
            .from(portfolioViews)
            .where(inArray(portfolioViews.portfolioId, ids))
            .orderBy(portfolioViews.day),
          db
            .select({
              portfolioId: messages.portfolioId,
              from: messages.senderName,
              email: messages.senderEmail,
              message: messages.body,
              status: messages.status,
              receivedAt: messages.createdAt,
            })
            .from(messages)
            .where(inArray(messages.portfolioId, ids))
            .orderBy(desc(messages.createdAt))
            .limit(EXPORT_MESSAGE_LIMIT),
        ]);

  return {
    account: { ...user, signInMethods, sessions: activeSessions, daysUsed: daysUsed.map(({ day }) => day) },
    portfolios: ownPortfolios.map(({ id, ...portfolio }) => ({
      ...portfolio,
      visitsPerDay: visits
        .filter((row) => row.portfolioId === id)
        .map(({ day, visits: total }) => ({ day, visits: total })),
      messages: received
        .filter((row) => row.portfolioId === id)
        .map(({ from, email, message, status, receivedAt }) => ({
          from,
          email,
          message,
          status,
          receivedAt,
        })),
    })),
    addressHistory,
    premium: { passes, interest },
  };
}

export type AccountExport = NonNullable<Awaited<ReturnType<typeof getAccountExport>>>;
