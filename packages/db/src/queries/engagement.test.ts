import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Database } from '../client';
import { messages, type ReportReason, slugHistory, users, verifications } from '../schema';
import { addUser, ADMIN, createTestDb, newPortfolio } from '../testing/create-test-db';
import { deleteAccount, getAccountExport } from './account';
import {
  countUnreadMessages,
  createMessage,
  deleteMessages,
  findMessage,
  listDailyMessages,
  listMessages,
  markAllMessagesRead,
  recordView,
  setAcceptsMessages,
  setMessagesStatus,
} from './engagement';
import { dismissReports, listOpenReports } from './moderation';
import { createPortfolioWithinLimit, findPortfolioForUser } from './portfolios';
import { publishPortfolio } from './publishing';
import { createReport } from './reports';

let db: Database;
let close: () => Promise<void>;
beforeAll(async () => ({ db, close } = await createTestDb()));
afterAll(() => close());

const limits = { perSenderPerHour: 3, perPagePerDay: 5 };

async function addPage(slug: string, email?: string) {
  const input = newPortfolio(await addUser(db, email));
  await createPortfolioWithinLimit(db, input);
  const row = await findPortfolioForUser(db, input.userId, input.portfolioId);
  if (!row) throw new Error('The portfolio was not made.');
  await publishPortfolio(db, {
    ...input,
    slug,
    snapshot: { content: input.content, templateId: input.templateId, theme: input.theme },
    draftUpdatedAt: row.updatedAt,
    holdDays: 30,
    maxChanges: 3,
    maxReleases: 10,
    changeWindowDays: 30,
  });
  return input;
}

const write = (slug: string, body: string, senderHash: string) =>
  createMessage(db, { slug, senderName: 'Shivam', senderEmail: '', body, senderHash, limits });

describe('messages', () => {
  it('limits one sender across pages, and one page across senders', async () => {
    await addPage('mail-a');
    await addPage('mail-b');
    expect(await write('mail-a', 'one', 'x')).toEqual({ ok: true });
    expect(await write('mail-b', 'two', 'x')).toEqual({ ok: true });
    expect(await write('mail-a', 'three', 'x')).toEqual({ ok: true });
    expect(await write('mail-b', 'four', 'x')).toEqual({ ok: false, reason: 'senderLimit' });
    for (const sender of ['p', 'q', 'r']) await write('mail-a', 'hello', sender);
    expect(await write('mail-a', 'hello', 's')).toEqual({ ok: false, reason: 'pageLimit' });
  });

  it('stores a message that arrives twice once', async () => {
    const { userId } = await addPage('mail-twice');
    await write('mail-twice', 'same words', 'twice');
    expect(await write('mail-twice', 'same words', 'twice')).toEqual({ ok: true });
    expect(await listMessages(db, userId, { view: 'inbox', limit: 10 })).toHaveLength(1);
  });

  it('refuses a page that is closed to messages or not there', async () => {
    const { userId, portfolioId } = await addPage('mail-closed');
    await setAcceptsMessages(db, userId, portfolioId, false);
    expect(await write('mail-closed', 'hello', 'c')).toEqual({ ok: false, reason: 'closed' });
    expect(await write('nobody-here', 'hello', 'c')).toEqual({ ok: false, reason: 'notFound' });
  });

  it.each(['newest', 'oldest'] as const)('pages through every message once, %s first', async (sort) => {
    const { userId, portfolioId } = await addPage(`mail-pages-${sort}`);
    const createdAt = new Date('2026-01-01T00:00:00Z');
    await db.insert(messages).values(
      Array.from({ length: 7 }, (_, index) => ({
        portfolioId,
        senderName: 'Shivam',
        body: `message ${index}`,
        senderHash: 'pages',
        createdAt,
      })),
    );
    const seen: string[] = [];
    let after: { createdAt: Date; id: string } | undefined;
    for (let page = 0; page < 4; page += 1) {
      const rows = await listMessages(db, userId, { view: 'inbox', limit: 3, sort, after });
      seen.push(...rows.map((row) => row.body));
      after = rows.at(-1) ?? after;
    }
    expect(new Set(seen).size).toBe(7);
    expect(seen).toHaveLength(7);
  });

  it('finds messages by view, page, words and order', async () => {
    const { userId, portfolioId } = await addPage('mail-find');
    const add = (senderName: string, body: string, status: 'unread' | 'read' | 'archived', day: number) => ({
      portfolioId,
      senderName,
      body,
      status,
      senderHash: 'find',
      createdAt: new Date(Date.UTC(2026, 0, day)),
    });
    await db
      .insert(messages)
      .values([
        add('Shivam', 'about the 100% remote role', 'unread', 1),
        add('Someone', 'about 100 other things', 'read', 2),
        add('Someone', 'an old one', 'archived', 3),
      ]);
    const bodies = async (query: Omit<Parameters<typeof listMessages>[2], 'limit'>) =>
      (await listMessages(db, userId, { limit: 10, ...query })).map((row) => row.body);

    expect(await bodies({ view: 'inbox' })).toEqual(['about 100 other things', 'about the 100% remote role']);
    expect(await bodies({ view: 'inbox', sort: 'oldest' })).toEqual([
      'about the 100% remote role',
      'about 100 other things',
    ]);
    expect(await bodies({ view: 'unread' })).toEqual(['about the 100% remote role']);
    expect(await bodies({ view: 'archived' })).toEqual(['an old one']);
    expect(await bodies({ view: 'inbox', search: 'SHIVAM' })).toEqual(['about the 100% remote role']);
    // The sign is a character to find, not "anything".
    expect(await bodies({ view: 'inbox', search: '100%' })).toEqual(['about the 100% remote role']);
    expect(await bodies({ view: 'inbox', portfolioId: '00000000-0000-4000-8000-000000000000' })).toEqual([]);

    expect(await listDailyMessages(db, userId, '2026-01-02')).toHaveLength(2);
    expect(await listDailyMessages(db, await addUser(db), '2026-01-01')).toEqual([]);
  });

  it('marks everything read, for one account only', async () => {
    const mine = await addPage('mail-all-mine');
    const other = await addPage('mail-all-other');
    await write('mail-all-mine', 'one for me', 'all');
    await write('mail-all-other', 'one for them', 'all');
    expect(await markAllMessagesRead(db, mine.userId)).toBe(1);
    expect(await countUnreadMessages(db, mine.userId)).toBe(0);
    expect(await countUnreadMessages(db, other.userId)).toBe(1);
  });

  it('never lets another account change or delete one', async () => {
    const { userId } = await addPage('mail-owned');
    await write('mail-owned', 'private', 'owned');
    const [message] = await listMessages(db, userId, { view: 'inbox', limit: 1 });
    const stranger = await addUser(db);
    const ids = [message?.id ?? ''];
    expect(await setMessagesStatus(db, stranger, ids, 'archived')).toBe(0);
    expect(await deleteMessages(db, stranger, ids)).toBe(0);
    expect(await findMessage(db, stranger, ids[0] ?? '')).toBeNull();
    expect((await findMessage(db, userId, ids[0] ?? ''))?.body).toBe('private');
    expect(await listMessages(db, stranger, { view: 'inbox', limit: 10 })).toEqual([]);
    expect(await deleteMessages(db, userId, ids)).toBe(1);
  });
});

describe('visits', () => {
  it('counts a visitor, and not the owner', async () => {
    const { userId } = await addPage('seen');
    expect(await recordView(db, 'seen', null)).toBe(true);
    expect(await recordView(db, 'seen', userId)).toBe(false);
    expect(await recordView(db, 'not-a-page', null)).toBe(false);
  });
});

describe('reports', () => {
  it('shows the most harmful page first, and stores the same report once', async () => {
    const mild = await addPage('mild');
    const serious = await addPage('serious');
    const report = (portfolioId: string, reason: ReportReason, details: string) =>
      createReport(db, { portfolioId, slug: 'any', reason, details, maxOpen: 3 });
    expect(await report(mild.portfolioId, 'other', 'a')).toBe(true);
    expect(await report(mild.portfolioId, 'other', 'a')).toBe(false);
    expect(await report(mild.portfolioId, 'other', 'b')).toBe(true);
    expect(await report(mild.portfolioId, 'other', 'c')).toBe(true);
    expect(await report(mild.portfolioId, 'other', 'd')).toBe(false);
    expect(await report(serious.portfolioId, 'scam', '')).toBe(true);

    const [first] = await listOpenReports(db, ['scam', 'other'], 1);
    expect(first?.portfolioId).toBe(serious.portfolioId);
    const all = await listOpenReports(db, ['scam', 'other']);
    expect(all).toHaveLength(4);
    expect(
      await dismissReports(
        db,
        all.map(({ id }) => id),
        ADMIN,
      ),
    ).toBe(4);
  });
});

describe('deleting an account', () => {
  it('leaves nothing but the address, on hold and without a name', async () => {
    const { userId } = await addPage('goodbye', 'Shivam@Example.com');
    await write('goodbye', 'hello', 'bye');
    await db.insert(verifications).values({
      id: 'link',
      identifier: 'token',
      value: JSON.stringify({ email: 'shivam@example.com' }),
      expiresAt: new Date(Date.now() + 60_000),
    });
    expect((await getAccountExport(db, userId))?.portfolios).toHaveLength(1);

    expect(await deleteAccount(db, userId, 30)).toHaveLength(1);
    expect(await deleteAccount(db, userId, 30)).toBeNull();
    expect(await db.select().from(verifications)).toEqual([]);
    expect((await db.select().from(users)).some(({ id }) => id === userId)).toBe(false);
    const held = await db.select().from(slugHistory);
    expect(held).toContainEqual(
      expect.objectContaining({ slug: 'goodbye', userId: null, portfolioId: null }),
    );
  });
});
