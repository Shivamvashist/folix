import { DEFAULT_TEMPLATE_ID } from '@folix/schema';
import { eq, sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { Database } from '../client';
import {
  adminAudit,
  dailyCounts,
  portfolios,
  portfolioViews,
  sessions,
  siteVisits,
  userDays,
  users,
} from '../schema';
import { addUser, ADMIN, createTestDb, newPortfolio } from '../testing/create-test-db';
import { deleteAccount } from './account';
import { consumeNonce, listAudit } from './admin-audit';
import { getAiOverview, getAiUseOf, listAiCalls, recordAiUsage, setAiPrice } from './ai-usage';
import { findBan, setBan } from './bans';
import { createMessage, recordView } from './engagement';
import {
  dismissReports,
  endTakedown,
  findPageOfUser,
  listOpenReports,
  takeDownPortfolio,
} from './moderation';
import { findUserRecord, listPagesOfUser, listUsers } from './people';
import { createPortfolioWithinLimit, findPortfolioForUser } from './portfolios';
import { findPublishedBySlug, listPublishedSlugs, publishPortfolio } from './publishing';
import { createReport } from './reports';
import { countActiveUsers, getBreakdowns, getStanding, listMetrics } from './stats';
import { countTemplateUse, listOffTemplates, setTemplateLive } from './template-settings';
import { recordSiteVisit, recordUserDay } from './usage';

let db: Database;
let close: () => Promise<void>;
beforeAll(async () => ({ db, close } = await createTestDb()));
afterAll(() => close());

const TODAY = new Date().toISOString().slice(0, 10);
const range = { from: TODAY, to: TODAY, interval: 'day' } as const;

async function addPage(slug: string, userId?: string) {
  const input = newPortfolio(userId ?? (await addUser(db)));
  await createPortfolioWithinLimit(db, input);
  const row = await findPortfolioForUser(db, input.userId, input.portfolioId);
  if (!row) throw new Error('The portfolio was not made.');
  const publish = () =>
    publishPortfolio(db, {
      ...input,
      slug,
      snapshot: { content: input.content, templateId: input.templateId, theme: input.theme },
      draftUpdatedAt: row.updatedAt,
      holdDays: 30,
      maxChanges: 3,
      maxReleases: 5,
      changeWindowDays: 30,
    });
  expect((await publish()).ok).toBe(true);
  return { ...input, publish };
}

const auditOf = async (target: string) => {
  const { entries } = await listAudit(db, { limit: 100 });
  return entries.filter((entry) => entry.target === target).map((entry) => entry.action);
};

describe('a ban', () => {
  it('signs the person out, hides everything they have, and undoes itself completely', async () => {
    const { userId, portfolioId, publish } = await addPage('banned-page');
    await db
      .insert(sessions)
      .values({ id: 's1', token: 't1', userId, expiresAt: new Date(Date.now() + 60_000) });
    const message = { slug: 'banned-page', senderName: 'S', senderEmail: 's@example.com', senderHash: 'h' };
    const write = (body: string) =>
      createMessage(db, { ...message, body, limits: { perSenderPerHour: 9, perPagePerDay: 9 } });

    expect(await setBan(db, userId, 'scam', ADMIN)).toEqual({
      ok: true,
      hasChanged: true,
      pages: [{ portfolioId, slug: 'banned-page' }],
    });
    expect((await findBan(db, userId))?.reason).toBe('scam');
    expect(await db.select().from(sessions).where(eq(sessions.userId, userId))).toEqual([]);
    expect(await findPublishedBySlug(db, 'banned-page')).toBeNull();
    expect((await listPublishedSlugs(db)).map((page) => page.slug)).not.toContain('banned-page');
    expect(await recordView(db, 'banned-page', null)).toBe(false);
    expect(await write('hello')).toEqual({ ok: false, reason: 'notFound' });
    expect(await publish()).toEqual({ ok: false, reason: 'banned' });

    expect(await setBan(db, userId, null, ADMIN)).toMatchObject({ ok: true, hasChanged: true });
    expect(await findBan(db, userId)).toBeNull();
    expect(await findPublishedBySlug(db, 'banned-page')).not.toBeNull();
    expect(await write('hello')).toEqual({ ok: true });
    expect(await auditOf(userId)).toEqual(['userUnbanned', 'userBanned']);
  });

  it('is written down once however often it is sent, and again for another reason', async () => {
    const userId = await addUser(db);
    await setBan(db, userId, 'spam', ADMIN);
    const first = await findBan(db, userId);
    expect(await setBan(db, userId, 'spam', ADMIN)).toMatchObject({ hasChanged: false });
    expect(await setBan(db, userId, 'scam', ADMIN)).toMatchObject({ hasChanged: true });
    expect(await findBan(db, userId)).toEqual({ at: first?.at, reason: 'scam' });
    expect(await auditOf(userId)).toHaveLength(2);
    expect(await setBan(db, await addUser(db), null, ADMIN)).toMatchObject({ hasChanged: false });
  });

  it('refuses an admin and somebody who is not there, also in the database itself', async () => {
    const userId = await addUser(db);
    await db.update(users).set({ role: 'admin' }).where(eq(users.id, userId));
    expect(await setBan(db, userId, 'spam', ADMIN)).toEqual({ ok: false, reason: 'isAdmin' });
    expect(await setBan(db, 'nobody', 'spam', ADMIN)).toEqual({ ok: false, reason: 'notFound' });
    await expect(
      db.update(users).set({ bannedAt: new Date(), banReason: 'spam' }).where(eq(users.id, userId)),
    ).rejects.toThrow();
  });
});

describe('a takedown from the panel', () => {
  it('only reaches a page of the account that is named', async () => {
    const { userId, portfolioId } = await addPage('owned');
    const target = { portfolioId, by: ADMIN };
    const stranger = await addUser(db);
    expect(await takeDownPortfolio(db, { ...target, ownerId: stranger, reason: 'spam' })).toBeNull();
    expect(await findPublishedBySlug(db, 'owned')).not.toBeNull();
    const down = { ...target, ownerId: userId, reason: 'spam' } as const;
    expect(await takeDownPortfolio(db, down)).toEqual({ slug: 'owned', hasChanged: true });
    expect(await takeDownPortfolio(db, down)).toEqual({ slug: 'owned', hasChanged: false });
    expect(await endTakedown(db, { ...target, ownerId: stranger, outcome: 'live' })).toBeNull();
    expect(await endTakedown(db, { ...target, ownerId: userId, outcome: 'live' })).toMatchObject({
      isLive: true,
    });
    expect(await auditOf(portfolioId)).toEqual(['pageRestored', 'pageTakenDown']);
    expect(await findPageOfUser(db, userId, portfolioId)).toEqual({ slug: 'owned', status: 'published' });
    expect(await findPageOfUser(db, stranger, portfolioId)).toBeNull();
  });

  it('says whether the page can come back', async () => {
    const { userId, portfolioId } = await addPage('was-public');
    const draft = newPortfolio(userId);
    await createPortfolioWithinLimit(db, draft);
    const list = async () =>
      new Map((await listPagesOfUser(db, userId)).map((page) => [page.id, page.canBeRestored]));
    expect([...(await list()).values()]).toEqual([false, false]);
    for (const id of [portfolioId, draft.portfolioId]) {
      await takeDownPortfolio(db, { portfolioId: id, ownerId: userId, reason: 'spam', by: ADMIN });
    }
    expect((await list()).get(portfolioId)).toBe(true);
    expect((await list()).get(draft.portfolioId)).toBe(false);
  });
});

describe('the log', () => {
  it('names the account whose reports were dismissed', async () => {
    const { userId, portfolioId } = await addPage('reported');
    await createReport(db, { portfolioId, slug: 'reported', reason: 'spam', details: '', maxOpen: 5 });
    const ids = (await listOpenReports(db, ['spam'])).flatMap((report) =>
      report.portfolioId === portfolioId ? [report.id] : [],
    );
    expect(await dismissReports(db, ids, ADMIN)).toBe(1);
    expect(await dismissReports(db, ids, ADMIN)).toBe(0);
    const { entries } = await listAudit(db, { limit: 10, userId });
    expect(entries).toEqual([expect.objectContaining({ action: 'reportsDismissed', target: portfolioId })]);
  });

  it('cannot be changed, emptied or thinned out', async () => {
    await expect(db.update(adminAudit).set({ note: 'x' })).rejects.toThrow();
    await expect(db.delete(adminAudit)).rejects.toThrow();
    await expect(db.execute(sql`truncate admin_audit`)).rejects.toThrow();
  });

  it('comes in pages that neither skip nor repeat a line', async () => {
    const { entries: all } = await listAudit(db, { limit: 100 });
    const seen = [];
    let after: Parameters<typeof listAudit>[1]['after'];
    do {
      const page = await listAudit(db, { limit: 2, after });
      seen.push(...page.entries);
      after = page.next ?? undefined;
    } while (after);
    expect(seen).toEqual(all);
  });
});

describe('a signed request', () => {
  it('works once', async () => {
    expect(await consumeNonce(db, 'once', 300)).toBe(true);
    expect(await consumeNonce(db, 'once', 300)).toBe(false);
    const both = await Promise.all([consumeNonce(db, 'two', 300), consumeNonce(db, 'two', 300)]);
    expect(both.sort()).toEqual([false, true]);
  });
});

describe('templates', () => {
  it('are on until switched off, and a change is written down once', async () => {
    expect(await setTemplateLive(db, 'kiln', true, ADMIN)).toBe(false);
    expect(await setTemplateLive(db, 'kiln', false, ADMIN)).toBe(true);
    expect(await setTemplateLive(db, 'kiln', false, ADMIN)).toBe(false);
    expect(await listOffTemplates(db)).toEqual(['kiln']);
    expect(await setTemplateLive(db, 'kiln', true, ADMIN)).toBe(true);
    expect(await setTemplateLive(db, 'mantle', false, ADMIN)).toBe(true);
    expect(await listOffTemplates(db)).toEqual(['mantle']);
    expect(await auditOf('kiln')).toEqual(['templateSwitchedOn', 'templateSwitchedOff']);
  });

  it('never leave a page without one to fall back to', async () => {
    await expect(setTemplateLive(db, DEFAULT_TEMPLATE_ID, false, ADMIN)).rejects.toThrow();
    expect(await listOffTemplates(db)).not.toContain(DEFAULT_TEMPLATE_ID);
  });

  it('are counted by what is chosen and by what is public', async () => {
    const { portfolioId } = await addPage('wears-ink');
    await db.update(portfolios).set({ templateId: 'nova' }).where(eq(portfolios.id, portfolioId));
    const use = await countTemplateUse(db);
    expect(use).toContainEqual({ id: 'nova', pages: 1, livePages: 0 });
    expect(use.find((row) => row.id === DEFAULT_TEMPLATE_ID)?.livePages).toBeGreaterThan(0);
  });
});

describe('the numbers', () => {
  beforeEach(async () => {
    for (const table of [siteVisits, userDays, portfolioViews, dailyCounts]) await db.delete(table);
  });

  const totalOf = async (metric: string) =>
    (await listMetrics(db, range))
      .filter((row) => row.metric === metric && row.isCurrent)
      .reduce((sum, row) => sum + row.total, 0);

  it('count what happens as it happens, and keep it when the account is gone', async () => {
    const { userId, publish } = await addPage('counted-page');
    await publish();
    expect(await totalOf('signUps')).toBe(1);
    expect(await totalOf('pagesCreated')).toBe(1);
    expect(await totalOf('pagesPublished')).toBe(1);
    await deleteAccount(db, userId, 30);
    expect(await totalOf('signUps')).toBe(1);
    expect(await totalOf('accountsDeleted')).toBe(1);
    expect(await totalOf('pagesDeleted')).toBe(1);
  });

  it('add visits up, and tell the window from the one before it', async () => {
    await recordSiteVisit(db, { area: 'home', source: 'direct', novelty: 'ever' });
    await recordSiteVisit(db, { area: 'home', source: 'direct', novelty: null });
    await recordSiteVisit(db, { area: 'tour', source: 'search', novelty: 'month' });
    await db.insert(siteVisits).values({
      day: sql`(now() at time zone 'utc')::date - 1`,
      area: 'home',
      source: 'direct',
      visits: 7,
    });
    const rows = (await listMetrics(db, range)).filter((row) => row.metric === 'siteVisits');
    expect(rows).toContainEqual({ metric: 'siteVisits', bucket: TODAY, isCurrent: true, total: 3 });
    expect(rows.find((row) => !row.isCurrent)?.total).toBe(7);
    const { visitsByArea, visitsBySource } = await getBreakdowns(db, range);
    expect(visitsByArea).toEqual([
      { area: 'home', visits: 2 },
      { area: 'tour', visits: 1 },
    ]);
    expect(visitsBySource[0]).toEqual({ source: 'direct', visits: 2 });
  });

  it('count a person once however often they come', async () => {
    const [one, two] = [await addUser(db), await addUser(db)];
    await recordUserDay(db, one);
    await recordUserDay(db, one);
    await db.insert(userDays).values([
      { userId: one, day: '2026-03-02' },
      { userId: one, day: '2026-03-04' },
      { userId: two, day: '2026-03-04' },
      { userId: two, day: '2026-02-20' },
    ]);
    const week = await countActiveUsers(db, { from: '2026-03-01', to: '2026-03-14', interval: 'week' });
    expect(week).toEqual({ steps: [{ bucket: '2026-03-02', total: 2 }], value: 2, previous: 1 });
    expect((await countActiveUsers(db, range)).value).toBe(1);
  });

  it('say how things stand, with the page of a banned account not live', async () => {
    const before = await getStanding(db);
    const { userId } = await addPage('stands');
    expect((await getStanding(db)).pages.live).toBe(before.pages.live + 1);
    await setBan(db, userId, 'spam', ADMIN);
    const after = await getStanding(db);
    expect(after.pages.live).toBe(before.pages.live);
    expect(after.bannedUsers).toBe(before.bannedUsers + 1);
  });
});

describe('the AI bill', () => {
  const call = { feature: 'readCv', model: 'gemini-3.8-flash', outcome: 'ok', durationMs: 1000 } as const;

  it('uses the price of the day, and says what has none', async () => {
    const userId = await addUser(db);
    const add = (extra: object) =>
      recordAiUsage(db, userId, { ...call, inputTokens: 0, outputTokens: 0, ...extra });
    await setAiPrice(
      db,
      { model: 'priced', validFrom: new Date(0), inputMicros: 1_000_000, outputMicros: 4_000_000 },
      ADMIN,
    );
    await add({ model: 'priced', inputTokens: 10_000, outputTokens: 2000 });
    await add({ model: 'priced', outcome: 'failed' });
    await add({ model: 'unknown', inputTokens: 5 });

    const { totals, extras, models, topUsers, steps } = await getAiOverview(db, range);
    expect(totals).toMatchObject({ calls: 3, failedCalls: 1, inputTokens: 10_005, costMicros: 18_000 });
    expect(extras).toMatchObject({ unpricedCalls: 1, countedCalls: 2, billedCalls: 1, medianMs: 1000 });
    expect(models[0]).toMatchObject({ model: 'priced', calls: 2 });
    expect(topUsers[0]).toMatchObject({ userId, calls: 3, costMicros: 18_000 });
    expect(steps).toEqual([expect.objectContaining({ bucket: TODAY, calls: 3 })]);
    expect(await getAiUseOf(db, userId)).toMatchObject({ calls: 3, costMicros: 18_000 });

    const first = await listAiCalls(db, { limit: 2 });
    const rest = await listAiCalls(db, { limit: 2, after: first.next ?? undefined });
    expect([...first.calls, ...rest.calls].map((row) => row.costMicros).sort()).toEqual([0, 18_000, null]);
    expect(rest.next).toBeNull();
  });

  it('knows both prices of the model in use, and corrects one without a second line', async () => {
    const { prices } = await getAiOverview(db, range);
    const known = prices.filter((price) => price.model === call.model);
    expect(known.map((price) => price.outputMicros)).toEqual([7_500_000, 3_750_000]);
    const price = { model: 'x', validFrom: new Date(0), inputMicros: 1, outputMicros: 1 };
    expect(await setAiPrice(db, price, ADMIN)).toBe(true);
    expect(await setAiPrice(db, price, ADMIN)).toBe(false);
    expect(await setAiPrice(db, { ...price, inputMicros: 2 }, ADMIN)).toBe(true);
    expect(await auditOf('x')).toHaveLength(2);
  });
});

describe('the list of accounts', () => {
  const query = { search: '', filter: 'all', limit: 50 } as const;

  it('finds by name, email, id and address, and treats % as a character', async () => {
    const { userId } = await addPage('findable-page');
    await db.update(users).set({ email: 'a_100%@example.com' }).where(eq(users.id, userId));
    const find = async (search: string) =>
      (await listUsers(db, { ...query, search })).users.map((user) => user.id);
    expect(await find('findable')).toEqual([userId]);
    expect(await find('A_100%')).toEqual([userId]);
    expect(await find('a%0%z')).toEqual([]);
    expect(await find(userId)).toEqual([userId]);
  });

  it('counts the pages of each account and not of the others', async () => {
    const { userId } = await addPage('first-of-two');
    await createPortfolioWithinLimit(db, newPortfolio(userId));
    await recordUserDay(db, userId);
    await recordView(db, 'first-of-two', null);
    expect(await findUserRecord(db, userId)).toMatchObject({ pages: 2, livePages: 1, lastActiveDay: TODAY });
    const pages = await listPagesOfUser(db, userId);
    expect(pages[0]).toMatchObject({ slug: 'first-of-two', views: 1, messages: 0, openReports: 0 });
    expect(pages[1]).toMatchObject({ slug: null, views: 0 });
    await setBan(db, userId, 'spam', ADMIN);
    const { users: banned } = await listUsers(db, { ...query, filter: 'banned' });
    expect(banned.find((user) => user.id === userId)).toMatchObject({ pages: 2, livePages: 0 });
    expect(await findUserRecord(db, 'nobody')).toBeNull();
  });

  it('comes in pages that neither skip nor repeat an account', async () => {
    const seen: string[] = [];
    let after: Parameters<typeof listUsers>[1]['after'];
    do {
      const page = await listUsers(db, { ...query, limit: 3, after });
      seen.push(...page.users.map((user) => user.id));
      after = page.next ?? undefined;
    } while (after);
    const total = await db.select({ id: users.id }).from(users);
    expect(new Set(seen).size).toBe(total.length);
    expect(seen).toHaveLength(total.length);
  });
});
