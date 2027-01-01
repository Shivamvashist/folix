import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Database } from '../client';
import { siteVisits, waitlist } from '../schema';
import { createTestDb } from '../testing/create-test-db';
import { recordSiteVisit } from './usage';
import { countWaitlist, joinWaitlist } from './waitlist';

let db: Database;
let close: () => Promise<void>;
beforeAll(async () => ({ db, close } = await createTestDb()));
afterAll(() => close());

const entry = { name: 'Shivam', email: 'hello@example.com', monthlyPriceInr: null, feedback: null };
const answers = { price: waitlist.monthlyPriceInr, feedback: waitlist.feedback, name: waitlist.name };

describe('the waitlist', () => {
  it('has an address once, and keeps no answer as no answer', async () => {
    await joinWaitlist(db, entry);
    await joinWaitlist(db, entry);
    expect(await db.select(answers).from(waitlist)).toEqual([
      { name: 'Shivam', price: null, feedback: null },
    ]);
  });

  it('takes answers that were left out, and never changes one that was given', async () => {
    await joinWaitlist(db, { ...entry, monthlyPriceInr: 0 });
    await joinWaitlist(db, { ...entry, name: 'Somebody else', monthlyPriceInr: 500, feedback: 'More fish' });
    await joinWaitlist(db, { ...entry, feedback: 'No fish' });
    expect(await db.select(answers).from(waitlist)).toEqual([
      { name: 'Shivam', price: 0, feedback: 'More fish' },
    ]);
  });

  it('counts people and not tries', async () => {
    await joinWaitlist(db, entry);
    expect(await countWaitlist(db)).toBe(1);
  });

  it('refuses a price out of range', async () => {
    await expect(
      joinWaitlist(db, { ...entry, email: 'a@example.com', monthlyPriceInr: 1001 }),
    ).rejects.toThrow();
  });
});

describe('visitors', () => {
  it('are counted once a day, once a month and once ever, whatever the number of visits', async () => {
    const visit = { area: 'waitlist', source: 'social' } as const;
    for (const novelty of ['ever', 'month', 'day', null, null] as const) {
      await recordSiteVisit(db, { ...visit, novelty });
    }
    const [row] = await db
      .select({
        visits: siteVisits.visits,
        day: siteVisits.dayVisitors,
        month: siteVisits.monthVisitors,
        ever: siteVisits.firstVisitors,
      })
      .from(siteVisits)
      .where(sql`${siteVisits.area} = 'waitlist'`);
    expect(row).toEqual({ visits: 5, day: 3, month: 2, ever: 1 });
  });
});
