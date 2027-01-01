import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Database } from '../client';
import {
  adminNonces,
  messages,
  premiumEvents,
  rateLimits,
  sessions,
  slugHistory,
  userDays,
  verifications,
} from '../schema';
import { addUser, createTestDb, newPortfolio } from '../testing/create-test-db';
import { cleanUpExpired } from './cleanup';
import { createPortfolioWithinLimit } from './portfolios';
import { consumeRateLimit } from './rate-limits';

let db: Database;
let close: () => Promise<void>;
beforeAll(async () => ({ db, close } = await createTestDb()));
afterAll(() => close());

const PAST = new Date(Date.now() - 48 * 60 * 60 * 1000);
const FUTURE = new Date(Date.now() + 60 * 60 * 1000);

describe('consumeRateLimit', () => {
  const use = (key: string, max = 3) => consumeRateLimit(db, { key, max, windowSeconds: 60 });

  it('allows up to the limit and says how long to wait', async () => {
    const results = [];
    for (let index = 0; index < 5; index += 1) results.push(await use('a'));
    expect(results.map((result) => result.isAllowed)).toEqual([true, true, true, false, false]);
    expect(results[4]?.retryAfterSeconds).toBeGreaterThan(0);
    expect(results[4]?.retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  it('counts each key by itself', async () => {
    await use('b', 1);
    expect((await use('b', 1)).isAllowed).toBe(false);
    expect((await use('c', 1)).isAllowed).toBe(true);
  });

  it('does not let requests that arrive together pass', async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => use('burst', 4)));
    expect(results.filter((result) => result.isAllowed)).toHaveLength(4);
  });

  it('starts again when the window is over, and trying meanwhile does not move it', async () => {
    await use('d', 1);
    const [before] = await db.select().from(rateLimits).where(eq(rateLimits.key, 'd'));
    await use('d', 1);
    const [after] = await db.select().from(rateLimits).where(eq(rateLimits.key, 'd'));
    expect(after?.resetAt).toEqual(before?.resetAt);

    await db.update(rateLimits).set({ resetAt: PAST }).where(eq(rateLimits.key, 'd'));
    expect((await use('d', 1)).isAllowed).toBe(true);
    expect((await use('d', 1)).isAllowed).toBe(false);
  });
});

describe('cleanUpExpired', () => {
  it('removes what has run out and nothing else', async () => {
    await db.delete(rateLimits);
    const owner = newPortfolio(await addUser(db));
    await createPortfolioWithinLimit(db, owner);
    const { userId, portfolioId } = owner;
    await db.insert(sessions).values([
      { id: 'old', token: 'old', userId, expiresAt: PAST },
      { id: 'new', token: 'new', userId, expiresAt: FUTURE },
    ]);
    await db.insert(verifications).values([
      { id: 'old', identifier: 'old', value: '{}', expiresAt: PAST },
      { id: 'new', identifier: 'new', value: '{}', expiresAt: FUTURE },
    ]);
    await db.insert(rateLimits).values([
      { key: 'old', count: 1, resetAt: PAST },
      { key: 'new', count: 1, resetAt: FUTURE },
    ]);
    await db.insert(slugHistory).values([
      { slug: 'gone', holdUntil: PAST },
      { slug: 'held', holdUntil: FUTURE },
      { slug: 'counted', userId, portfolioId, holdUntil: PAST },
    ]);
    const message = { portfolioId, senderName: 'Shivam', body: 'Hello', senderHash: 'x' };
    await db.insert(messages).values([{ ...message, createdAt: PAST }, message]);

    await db.insert(adminNonces).values([
      { nonce: 'old', expiresAt: PAST },
      { nonce: 'new', expiresAt: FUTURE },
    ]);
    await db.insert(userDays).values([
      { userId, day: '2020-01-01' },
      { userId, day: new Date().toISOString().slice(0, 10) },
    ]);

    await db.insert(premiumEvents).values([
      { userId, place: 'home', step: 'seen', at: new Date('2020-01-01') },
      { userId, place: 'home', step: 'seen' },
    ]);

    const once = await cleanUpExpired(db);
    expect(Object.values(once)).toEqual(Object.values(once).map(() => 1));
    const again = await cleanUpExpired(db);
    expect(Object.values(again)).toEqual(Object.values(once).map(() => 0));
    expect(Object.keys(once)).toHaveLength(8);
    expect(await db.select().from(userDays)).toHaveLength(1);
    expect(await db.select().from(adminNonces)).toHaveLength(1);

    expect((await db.select().from(sessions)).map((row) => row.id)).toEqual(['new']);
    expect((await db.select().from(slugHistory)).map((row) => row.slug).sort()).toEqual(['counted', 'held']);
    const [kept] = await db.select({ total: sql<number>`count(*)::int` }).from(messages);
    expect(kept?.total).toBe(2);
  });
});
