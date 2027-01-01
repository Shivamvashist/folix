import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Database } from '../client';
import { portfolios, premiumPasses } from '../schema';
import { addUser, createTestDb, newPortfolio } from '../testing/create-test-db';
import { deleteAccount, getAccountExport } from './account';
import { createPortfolioWithinLimit } from './portfolios';
import {
  endPasses,
  findPremiumEnd,
  findWantedPass,
  getPremiumInterest,
  givePass,
  listWantedPasses,
  ownerPremiumEnd,
  recordPremiumEvent,
} from './premium';

let db: Database;
let close: () => Promise<void>;
beforeAll(async () => ({ db, close } = await createTestDb()));
afterAll(() => close());

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (date: Date | null) => Math.round(((date?.getTime() ?? NaN) - Date.now()) / DAY);

describe('passes', () => {
  it('starts with none', async () => {
    const userId = await addUser(db);
    expect(await findPremiumEnd(db, userId)).toBeNull();
    expect(await givePass(db, { userId: 'nobody', pass: 'month', source: 'gift' })).toBeNull();
  });

  it('adds a second one to the end of the first', async () => {
    const userId = await addUser(db);
    await givePass(db, { userId, pass: 'month', source: 'gift' });
    const first = await findPremiumEnd(db, userId);
    expect(daysFromNow(first)).toBeGreaterThanOrEqual(28);
    expect(daysFromNow(first)).toBeLessThanOrEqual(31);
    await givePass(db, { userId, pass: 'quarter', source: 'gift' });
    expect(daysFromNow(await findPremiumEnd(db, userId))).toBeGreaterThanOrEqual(117);
  });

  it('never covers the same days twice when two arrive together', async () => {
    const userId = await addUser(db);
    await Promise.all([1, 2].map(() => givePass(db, { userId, pass: 'month', source: 'gift' })));
    expect(daysFromNow(await findPremiumEnd(db, userId))).toBeGreaterThan(55);
  });

  it('counts a payment once, however often it is reported', async () => {
    const userId = await addUser(db);
    const pay = () => givePass(db, { userId, pass: 'month', source: 'payment', reference: 'pay_1' });
    const first = await pay();
    expect((await pay())?.endsAt).toEqual(first?.endsAt);
    expect(await db.$count(premiumPasses, eq(premiumPasses.userId, userId))).toBe(1);
  });

  it('starts from today when the last one is long over', async () => {
    const userId = await addUser(db);
    await db.insert(premiumPasses).values({
      userId,
      pass: 'month',
      source: 'gift',
      startsAt: new Date(Date.now() - 60 * DAY),
      endsAt: new Date(Date.now() - 30 * DAY),
    });
    expect(daysFromNow(await findPremiumEnd(db, userId))).toBe(-30);
    await givePass(db, { userId, pass: 'month', source: 'gift' });
    expect(daysFromNow(await findPremiumEnd(db, userId))).toBeLessThanOrEqual(31);
  });

  it('ends at once when it is taken back, with what would have followed', async () => {
    const userId = await addUser(db);
    await givePass(db, { userId, pass: 'month', source: 'gift' });
    await givePass(db, { userId, pass: 'month', source: 'gift' });
    expect(await endPasses(db, userId)).toBe(true);
    expect((await findPremiumEnd(db, userId))?.getTime()).toBeLessThanOrEqual(Date.now());
    expect(await endPasses(db, userId)).toBe(false);
  });

  it('is that of the owner, and of nobody else, when asked for with a page', async () => {
    const withPass = await addUser(db);
    const without = await addUser(db);
    await givePass(db, { userId: withPass, pass: 'month', source: 'gift' });
    for (const userId of [withPass, without]) await createPortfolioWithinLimit(db, newPortfolio(userId));
    const readEnd = async (userId: string) =>
      (await db.select({ end: ownerPremiumEnd }).from(portfolios).where(eq(portfolios.userId, userId)))[0];
    expect((await readEnd(withPass))?.end).toEqual(await findPremiumEnd(db, withPass));
    expect((await readEnd(without))?.end).toBeNull();
  });
});

describe('interest', () => {
  it('counts times and people, is in the download, and goes with the account', async () => {
    const userId = await addUser(db);
    const met = { userId, feature: 'badge', place: 'publish', detail: null } as const;
    await recordPremiumEvent(db, { ...met, step: 'seen' });
    await recordPremiumEvent(db, { ...met, step: 'seen' });
    await recordPremiumEvent(db, {
      ...met,
      feature: null,
      place: 'premium',
      step: 'wanted',
      detail: 'quarter',
    });
    const interest = await getPremiumInterest(db, new Date(Date.now() - DAY));
    expect(interest[0]).toEqual({ feature: 'badge', place: 'publish', step: 'seen', times: 2, people: 1 });
    expect(await findWantedPass(db, userId)).toBe('quarter');
    expect(await listWantedPasses(db, 10)).toMatchObject([{ userId, pass: 'quarter' }]);
    expect((await getAccountExport(db, userId))?.premium.interest).toHaveLength(3);
    await deleteAccount(db, userId, 30);
    expect(await getPremiumInterest(db, new Date(Date.now() - DAY))).toEqual([]);
  });
});
