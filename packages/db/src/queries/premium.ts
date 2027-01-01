import {
  PASS_MONTHS,
  type PassId,
  type PassSource,
  type PremiumFeature,
  type PremiumPlace,
  type PremiumStep,
} from '@folix/schema';
import { and, count, countDistinct, desc, eq, gt, gte, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { users } from '../schema/auth';
import { portfolios } from '../schema/portfolios';
import { premiumEvents, premiumPasses } from '../schema/premium';
import { type AdminActor, writeAudit } from './admin-audit';

/** When a pass really stops. */
const end = sql<Date>`coalesce(${premiumPasses.endedEarlyAt}, ${premiumPasses.endsAt})`;

/**
 * For a query on `portfolios`: when the premium of the page's owner ends or has ended, null when there never
 * was any. The names are written out, because the query builder leaves table names away where it sees one
 * table, and the comparison would then be of a pass with itself: true for everybody.
 */
export const ownerPremiumEnd = sql<Date | null>`(
  select max(coalesce(pass.ended_early_at, pass.ends_at))
  from premium_passes as pass
  where pass.user_id = portfolios.user_id
)`.mapWith((value: string | Date) => new Date(value));

/** When the premium of an account ends or has ended. Null when it never had any. */
export async function findPremiumEnd(db: Pick<Database, 'select'>, userId: string): Promise<Date | null> {
  const [row] = await db
    .select({ end: sql<Date | null>`max(${end})`.mapWith((value: string | Date) => new Date(value)) })
    .from(premiumPasses)
    .where(eq(premiumPasses.userId, userId));
  return row?.end ?? null;
}

type GivePassInput = {
  userId: string;
  pass: PassId;
  source: PassSource;
  /** The payment's id, say. Given again, the first pass is the answer and no second one is made. */
  reference?: string;
  /** Set when an admin gives it, for the log. */
  by?: AdminActor;
};

/** Gives an account a pass, from now or from the end of the one it has. Null when there is no such account. */
export async function givePass(
  db: Database,
  { userId, pass, source, reference, by }: GivePassInput,
): Promise<{ endsAt: Date; isNew: boolean } | null> {
  return db.transaction(async (tx) => {
    // Two at once must follow each other, not cover the same days.
    const [user] = await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
    if (!user) return null;
    if (reference) {
      const [given] = await tx
        .select({ endsAt: premiumPasses.endsAt })
        .from(premiumPasses)
        .where(and(eq(premiumPasses.reference, reference), eq(premiumPasses.userId, userId)));
      if (given) return { ...given, isNew: false };
    }
    const startsAt = sql`greatest(now(), (select max(coalesce(ended_early_at, ends_at)) from premium_passes where user_id = ${userId}))`;
    const [made] = await tx
      .insert(premiumPasses)
      .values({
        userId,
        pass,
        source,
        reference: reference ?? null,
        startsAt,
        endsAt: sql`${startsAt} + make_interval(months => ${PASS_MONTHS[pass]}::int)`,
      })
      .returning({ endsAt: premiumPasses.endsAt });
    if (by) await writeAudit(tx, by, { action: 'passGiven', target: pass, userId });
    return made ? { ...made, isNew: true } : null;
  });
}

/** Ends everything an account has now, and what would have followed. Returns whether there was any. */
export async function endPasses(db: Database, userId: string, by?: AdminActor): Promise<boolean> {
  return db.transaction(async (tx) => {
    const ended = await tx
      .update(premiumPasses)
      // Also one that has not begun: its end is then before its start, and it never counts.
      .set({ endedEarlyAt: sql`now()` })
      .where(and(eq(premiumPasses.userId, userId), gt(end, sql`now()`)));
    const hasEnded = (ended.rowCount ?? 0) > 0;
    if (hasEnded && by) await writeAudit(tx, by, { action: 'passEnded', target: userId, userId });
    return hasEnded;
  });
}

/** Every pass of an account, the latest first. */
export function listPasses(db: Database, userId: string) {
  return db
    .select({
      id: premiumPasses.id,
      pass: premiumPasses.pass,
      source: premiumPasses.source,
      startsAt: premiumPasses.startsAt,
      endsAt: premiumPasses.endsAt,
      endedEarlyAt: premiumPasses.endedEarlyAt,
    })
    .from(premiumPasses)
    .where(eq(premiumPasses.userId, userId))
    .orderBy(desc(premiumPasses.startsAt));
}

/** Leaves out "Made with Folix", or brings it back. Returns the address to refresh. */
export async function setHidesBadge(
  db: Database,
  userId: string,
  portfolioId: string,
  hidesBadge: boolean,
): Promise<{ slug: string | null } | null> {
  const [row] = await db
    .update(portfolios)
    .set({ hidesBadge })
    .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
    .returning({ slug: portfolios.slug });
  return row ?? null;
}

type PremiumEventInput = {
  userId: string;
  feature: PremiumFeature | null;
  place: PremiumPlace;
  step: PremiumStep;
  detail: string | null;
};

export async function recordPremiumEvent(db: Database, input: PremiumEventInput): Promise<void> {
  await db.insert(premiumEvents).values(input);
}

/** Whether an account has said that it wants a pass. */
export async function findWantedPass(db: Database, userId: string): Promise<string | null> {
  const [row] = await db
    .select({ detail: premiumEvents.detail })
    .from(premiumEvents)
    .where(and(eq(premiumEvents.userId, userId), eq(premiumEvents.step, 'wanted')))
    .orderBy(desc(premiumEvents.at))
    .limit(1);
  return row?.detail ?? null;
}

export type PremiumInterest = {
  feature: PremiumFeature | null;
  place: PremiumPlace;
  step: PremiumStep;
  times: number;
  people: number;
};

/** What people wanted since a moment: how often, and how many of them. */
export function getPremiumInterest(db: Database, since: Date): Promise<PremiumInterest[]> {
  return db
    .select({
      feature: premiumEvents.feature,
      place: premiumEvents.place,
      step: premiumEvents.step,
      times: count(),
      people: countDistinct(premiumEvents.userId),
    })
    .from(premiumEvents)
    .where(gte(premiumEvents.at, since))
    .groupBy(premiumEvents.feature, premiumEvents.place, premiumEvents.step)
    .orderBy(desc(count()));
}

/** How many accounts have a pass that is running. */
export async function countPremiumAccounts(db: Database): Promise<number> {
  const [row] = await db
    .select({ total: countDistinct(premiumPasses.userId) })
    .from(premiumPasses)
    .where(gt(end, sql`now()`));
  return row?.total ?? 0;
}

/** Who said they want a pass, the latest first, each account once. */
export async function listWantedPasses(db: Database, limit: number) {
  const latest = db
    .selectDistinctOn([premiumEvents.userId], {
      userId: premiumEvents.userId,
      pass: premiumEvents.detail,
      at: premiumEvents.at,
    })
    .from(premiumEvents)
    .where(eq(premiumEvents.step, 'wanted'))
    .orderBy(premiumEvents.userId, desc(premiumEvents.at))
    .as('latest');
  return db
    .select({ userId: latest.userId, email: users.email, pass: latest.pass, at: latest.at })
    .from(latest)
    .innerJoin(users, eq(users.id, latest.userId))
    .orderBy(desc(latest.at))
    .limit(limit);
}
