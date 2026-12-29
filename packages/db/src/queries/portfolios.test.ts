import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Database } from '../client';
import { addUser, createTestDb, newPortfolio } from '../testing/create-test-db';
import { createPortfolioWithinLimit, deletePortfolio, findPortfolioForUser, saveDraft } from './portfolios';
import {
  findPublishedBySlug,
  listPublishedSlugs,
  publishPortfolio,
  setSearchHidden,
  unpublishPortfolio,
} from './publishing';
import { getSlugHolder } from './slugs';
import { endTakedown, listTakenDownPages, takeDownPortfolio } from './moderation';

let db: Database;
let close: () => Promise<void>;
beforeAll(async () => ({ db, close } = await createTestDb()));
afterAll(() => close());

async function addPortfolio(userId?: string) {
  const input = newPortfolio(userId ?? (await addUser(db)));
  expect(await createPortfolioWithinLimit(db, input)).toEqual({ ok: true, portfolioId: input.portfolioId });
  return input;
}

async function publish(owner: { userId: string; portfolioId: string }, slug: string, draftUpdatedAt?: Date) {
  const row = await findPortfolioForUser(db, owner.userId, owner.portfolioId);
  if (!row) throw new Error('No portfolio to publish.');
  return publishPortfolio(db, {
    userId: owner.userId,
    portfolioId: owner.portfolioId,
    slug,
    snapshot: { content: row.draftContent, templateId: row.templateId, theme: row.theme },
    draftUpdatedAt: draftUpdatedAt ?? row.updatedAt,
    holdDays: 30,
    maxChanges: 3,
    maxReleases: 4,
    changeWindowDays: 30,
  });
}

describe('creating', () => {
  it('stops at the limit', async () => {
    const userId = await addUser(db);
    await addPortfolio(userId);
    await addPortfolio(userId);
    expect(await createPortfolioWithinLimit(db, newPortfolio(userId))).toEqual({
      ok: false,
      reason: 'limitReached',
    });
  });

  it('makes one portfolio when the same request arrives twice, also at the limit', async () => {
    const userId = await addUser(db);
    await addPortfolio(userId);
    const input = await addPortfolio(userId);
    expect(await createPortfolioWithinLimit(db, input)).toEqual({ ok: true, portfolioId: input.portfolioId });
  });
});

describe('saving a draft', () => {
  it('saves, and refuses a save made from an older version', async () => {
    const owner = await addPortfolio();
    const first = await findPortfolioForUser(db, owner.userId, owner.portfolioId);
    const base = first?.updatedAt ?? new Date();
    const edited = { ...owner.content, basics: { ...owner.content.basics, role: 'Engineer' } };
    const saved = await saveDraft(db, { ...owner, baseUpdatedAt: base, content: edited });
    expect(saved.ok).toBe(true);
    const other = { ...owner.content, basics: { ...owner.content.basics, role: 'Designer' } };
    expect(await saveDraft(db, { ...owner, baseUpdatedAt: base, content: other })).toEqual({
      ok: false,
      reason: 'stale',
    });
  });

  it('accepts the same save twice, for when the first reply was lost', async () => {
    const owner = await addPortfolio();
    const base = (await findPortfolioForUser(db, owner.userId, owner.portfolioId))?.updatedAt ?? new Date();
    const content = { ...owner.content, basics: { ...owner.content.basics, role: 'Engineer' } };
    const first = await saveDraft(db, { ...owner, baseUpdatedAt: base, content });
    expect(await saveDraft(db, { ...owner, baseUpdatedAt: base, content })).toEqual(first);
  });

  it('never touches another account', async () => {
    const owner = await addPortfolio();
    const stranger = await addUser(db);
    const row = await findPortfolioForUser(db, owner.userId, owner.portfolioId);
    expect(
      await saveDraft(db, { ...owner, userId: stranger, baseUpdatedAt: row?.updatedAt ?? new Date() }),
    ).toEqual({ ok: false, reason: 'notFound' });
    expect(await findPortfolioForUser(db, stranger, owner.portfolioId)).toBeNull();
    expect(await deletePortfolio(db, stranger, owner.portfolioId, 30)).toEqual({
      ok: false,
      reason: 'notFound',
    });
    expect(await unpublishPortfolio(db, stranger, owner.portfolioId)).toBeNull();
    expect(await setSearchHidden(db, stranger, owner.portfolioId, true)).toBeNull();
  });
});

describe('publishing', () => {
  it('puts the snapshot online and lists it for search engines until it is hidden', async () => {
    const owner = await addPortfolio();
    expect(await publish(owner, 'first-page')).toMatchObject({ ok: true, slug: 'first-page' });
    expect((await findPublishedBySlug(db, 'first-page'))?.id).toBe(owner.portfolioId);
    expect(await listPublishedSlugs(db)).toContainEqual(expect.objectContaining({ slug: 'first-page' }));
    await setSearchHidden(db, owner.userId, owner.portfolioId, true);
    expect(await listPublishedSlugs(db)).not.toContainEqual(expect.objectContaining({ slug: 'first-page' }));
    await unpublishPortfolio(db, owner.userId, owner.portfolioId);
    expect(await findPublishedBySlug(db, 'first-page')).toBeNull();
  });

  it('refuses a version that is not the latest', async () => {
    const owner = await addPortfolio();
    expect(await publish(owner, 'stale-page', new Date(0))).toEqual({ ok: false, reason: 'stale' });
  });

  it('refuses an address that is taken', async () => {
    await publish(await addPortfolio(), 'taken-page');
    expect(await publish(await addPortfolio(), 'taken-page')).toEqual({ ok: false, reason: 'slugTaken' });
  });

  it('holds an old address for its portfolio only', async () => {
    const owner = await addPortfolio();
    await publish(owner, 'old-page');
    await publish(owner, 'new-page');
    expect(await publish(await addPortfolio(), 'old-page')).toEqual({ ok: false, reason: 'slugHeld' });
    expect(await publish(owner, 'old-page')).toMatchObject({ ok: true, previousSlug: 'new-page' });
  });

  it('stops after three changes of address', async () => {
    const owner = await addPortfolio();
    for (const slug of ['move-a', 'move-b', 'move-c', 'move-d']) {
      expect((await publish(owner, slug)).ok).toBe(true);
    }
    expect(await publish(owner, 'move-e')).toEqual({ ok: false, reason: 'changeLimit' });
  });

  it('stops an account that keeps locking addresses up by deleting', async () => {
    const userId = await addUser(db);
    for (const slug of ['lock-a', 'lock-b', 'lock-c', 'lock-d']) {
      const owner = await addPortfolio(userId);
      expect((await publish(owner, slug)).ok).toBe(true);
      await deletePortfolio(db, userId, owner.portfolioId, 30);
      expect(await getSlugHolder(db, slug, owner.portfolioId)).toBe('held');
    }
    expect(await publish(await addPortfolio(userId), 'lock-e')).toEqual({
      ok: false,
      reason: 'releaseLimit',
    });
  });

  it('refuses a page that was taken down, and unpublishing is no way round it', async () => {
    const owner = await addPortfolio();
    await publish(owner, 'bad-page');
    await takeDownPortfolio(db, owner.portfolioId, 'spam');
    expect(await findPublishedBySlug(db, 'bad-page')).toBeNull();
    expect(await unpublishPortfolio(db, owner.userId, owner.portfolioId)).toBeNull();
    expect(await publish(owner, 'bad-page')).toEqual({ ok: false, reason: 'takenDown' });
  });

  it('refuses every page of that owner until the takedown ends, and deleting is no way round it', async () => {
    const userId = await addUser(db);
    const bad = await addPortfolio(userId);
    const copy = await addPortfolio(userId);
    const other = await addPortfolio();
    await publish(bad, 'scam-page');
    await publish(copy, 'scam-copy');
    await takeDownPortfolio(db, bad.portfolioId, 'scam');

    expect(await publish(copy, 'scam-copy')).toEqual({ ok: false, reason: 'accountBlocked' });
    expect(await publish(copy, 'scam-again')).toEqual({ ok: false, reason: 'accountBlocked' });
    expect(await deletePortfolio(db, userId, bad.portfolioId, 30)).toEqual({
      ok: false,
      reason: 'takenDown',
    });
    // A takedown leaves the owner's other page online, so the admin is told about it.
    const listed = (await listTakenDownPages(db)).find((page) => page.portfolioId === bad.portfolioId);
    expect(listed?.otherLiveSlugs).toEqual(['scam-copy']);
    expect((await publish(other, 'someone-else')).ok).toBe(true);

    await endTakedown(db, bad.portfolioId, 'unpublished');
    expect((await publish(copy, 'scam-copy')).ok).toBe(true);
    expect((await deletePortfolio(db, userId, bad.portfolioId, 30)).ok).toBe(true);
  });
});
