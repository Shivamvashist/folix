import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Database } from '../client';
import { customDomains, portfolios } from '../schema';
import { addUser, createTestDb, newPortfolio } from '../testing/create-test-db';
import {
  askForDomain,
  findDomain,
  findPageByHostname,
  isHostnameLive,
  listHeldHostnames,
  listLiveDomains,
  listWaitingDomains,
  markDomainHeld,
  noteDomainChecked,
  removeDomain,
  setDomainLive,
  setUsesSubdomain,
} from './domains';
import { createPortfolioWithinLimit, deletePortfolio, listPortfoliosByUser } from './portfolios';
import { givePass } from './premium';
import { findPublishedBySlug } from './publishing';

let db: Database;
let close: () => Promise<void>;
beforeAll(async () => ({ db, close } = await createTestDb()));
afterAll(() => close());

/** An account with one page, live at `slug`. */
async function addPage(slug: string) {
  const userId = await addUser(db);
  await createPortfolioWithinLimit(db, newPortfolio(userId));
  const [row] = await db
    .update(portfolios)
    .set({
      slug,
      status: 'published',
      publishedSnapshot: {
        content: newPortfolio(userId).content,
        templateId: 'ink',
        theme: { accent: 'lime' },
      },
    })
    .where(eq(portfolios.userId, userId))
    .returning({ id: portfolios.id });
  if (!row) throw new Error('No portfolio');
  return { userId, portfolioId: row.id };
}

describe('own domains', () => {
  it('serves nothing until the check has passed', async () => {
    const page = await addPage('dom-one');
    expect(await askForDomain(db, page.userId, page.portfolioId, 'one.com')).toEqual({
      slug: 'dom-one',
      previous: null,
    });
    expect(await findPageByHostname(db, 'one.com')).toBeNull();
    expect((await findPublishedBySlug(db, 'dom-one'))?.ownHostname).toBeNull();
    expect((await listPortfoliosByUser(db, page.userId))[0]?.ownHostname).toBeNull();

    expect(await setDomainLive(db, page.portfolioId, 'one.com')).toEqual({ slug: 'dom-one', lost: [] });
    expect(await findPageByHostname(db, 'one.com')).toEqual({
      portfolioId: page.portfolioId,
      slug: 'dom-one',
    });
    expect((await findPublishedBySlug(db, 'dom-one'))?.ownHostname).toBe('one.com');
    expect((await listPortfoliosByUser(db, page.userId))[0]?.ownHostname).toBe('one.com');
  });

  it('belongs to the owner of the page, for reading and for changing', async () => {
    const page = await addPage('dom-two');
    const stranger = await addUser(db);
    await askForDomain(db, page.userId, page.portfolioId, 'two.com');
    expect(await askForDomain(db, stranger, page.portfolioId, 'evil.com')).toBeNull();
    expect(await findDomain(db, stranger, page.portfolioId)).toBeNull();
    expect(await removeDomain(db, stranger, page.portfolioId)).toBeNull();
    expect(await setUsesSubdomain(db, stranger, page.portfolioId, true)).toBeNull();
    expect(await findDomain(db, page.userId, page.portfolioId)).toMatchObject({
      hostname: 'two.com',
      status: 'pending',
    });
  });

  it('can be wanted by several, and goes to the one who proves it last', async () => {
    const first = await addPage('dom-first');
    const second = await addPage('dom-second');
    for (const page of [first, second]) await askForDomain(db, page.userId, page.portfolioId, 'wanted.com');
    await setDomainLive(db, first.portfolioId, 'wanted.com');
    expect(await setDomainLive(db, second.portfolioId, 'wanted.com')).toEqual({
      slug: 'dom-second',
      lost: [first.portfolioId],
    });
    expect((await findPageByHostname(db, 'wanted.com'))?.slug).toBe('dom-second');
    expect(await findDomain(db, first.userId, first.portfolioId)).toBeNull();
  });

  it('starts over when another one is asked for, and stays as it is for the same', async () => {
    const page = await addPage('dom-change');
    await askForDomain(db, page.userId, page.portfolioId, 'old.com');
    await setDomainLive(db, page.portfolioId, 'old.com');
    await askForDomain(db, page.userId, page.portfolioId, 'old.com');
    expect((await findDomain(db, page.userId, page.portfolioId))?.status).toBe('live');
    const asked = await askForDomain(db, page.userId, page.portfolioId, 'new.com');
    expect(asked?.previous).toMatchObject({ hostname: 'old.com', status: 'live' });
    expect(await findDomain(db, page.userId, page.portfolioId)).toMatchObject({
      hostname: 'new.com',
      status: 'pending',
    });
    // A check of the old one that finishes late changes nothing.
    expect(await setDomainLive(db, page.portfolioId, 'old.com')).toBeNull();
    expect(await isHostnameLive(db, 'old.com')).toBe(false);
  });

  it('goes with the portfolio', async () => {
    const page = await addPage('dom-gone');
    await askForDomain(db, page.userId, page.portfolioId, 'gone.com');
    await setDomainLive(db, page.portfolioId, 'gone.com');
    await deletePortfolio(db, page.userId, page.portfolioId, 30);
    expect(await isHostnameLive(db, 'gone.com')).toBe(false);
  });

  it('is looked at again each day only while a pass runs and it was asked for lately', async () => {
    const [paid, free, old] = [
      await addPage('dom-paid'),
      await addPage('dom-free'),
      await addPage('dom-old'),
    ];
    for (const { userId } of [paid, old]) await givePass(db, { userId, pass: 'month', source: 'gift' });
    await askForDomain(db, paid.userId, paid.portfolioId, 'paid.com');
    await askForDomain(db, free.userId, free.portfolioId, 'free.com');
    await askForDomain(db, old.userId, old.portfolioId, 'old-wait.com');
    await db
      .update(customDomains)
      .set({ createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000) })
      .where(and(eq(customDomains.portfolioId, old.portfolioId)));
    const waiting = (await listWaitingDomains(db, 50)).map((row) => row.hostname);
    expect(waiting).toContain('paid.com');
    expect(waiting).not.toContain('free.com');
    expect(waiting).not.toContain('old-wait.com');
  });

  it('is let go of by whoever we answer for it, live or not, and by nobody else', async () => {
    const page = await addPage('dom-held');
    await askForDomain(db, page.userId, page.portfolioId, 'held.com');
    expect(await listHeldHostnames(db, page.userId)).toEqual([]);
    expect(await markDomainHeld(db, page.portfolioId, 'other.com')).toBe(false);
    expect(await markDomainHeld(db, page.portfolioId, 'held.com')).toBe(true);
    expect(await listHeldHostnames(db, page.userId)).toEqual(['held.com']);
    expect(await removeDomain(db, page.userId, page.portfolioId)).toMatchObject({
      hostname: 'held.com',
      status: 'pending',
      isHeld: true,
    });
    expect(await removeDomain(db, page.userId, page.portfolioId)).toBeNull();
  });

  it('rests after it has not led here for a day and a half, and is back with one good look', async () => {
    const page = await addPage('dom-broken');
    await givePass(db, { userId: page.userId, pass: 'month', source: 'gift' });
    await askForDomain(db, page.userId, page.portfolioId, 'broken.com');
    await setDomainLive(db, page.portfolioId, 'broken.com');
    expect((await listLiveDomains(db, 50)).map((row) => row.hostname)).toContain('broken.com');
    expect((await listWaitingDomains(db, 50)).map((row) => row.hostname)).not.toContain('broken.com');
    const look = (isBroken: boolean) => noteDomainChecked(db, page.portfolioId, 'broken.com', isBroken);
    const shown = async () => (await findPublishedBySlug(db, 'dom-broken'))?.ownHostname;

    expect(await look(true)).toMatchObject({ isBroken: true, isResting: false });
    expect(await shown()).toBe('broken.com');
    await db
      .update(customDomains)
      .set({ brokenSince: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) })
      .where(eq(customDomains.portfolioId, page.portfolioId));
    expect(await look(true)).toMatchObject({ isBroken: true, isResting: true });
    expect(await shown()).toBeNull();
    expect(await look(false)).toMatchObject({ isBroken: false, isResting: false });
    expect(await shown()).toBe('broken.com');
    expect(await noteDomainChecked(db, page.portfolioId, 'another.com')).toBeNull();
  });
});
