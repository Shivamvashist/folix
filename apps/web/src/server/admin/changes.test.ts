import { beforeEach, describe, expect, it, vi } from 'vitest';

type Page = { slug: string | null; status: string };
const db = vi.hoisted(() => ({
  endTakedown: vi.fn(),
  findPageOfUser: vi.fn(),
  takeDownPortfolio: vi.fn(),
}));
const expirePublicPages = vi.hoisted(() => vi.fn());

vi.mock('server-only', () => ({}));
vi.mock('@folix/db', () => db);
vi.mock('@/server/db', () => ({ db: {} }));
vi.mock('@/server/portfolio/public-cache', () => ({ expirePublicPages }));
vi.mock('@/server/templates/template-availability', () => ({ expireTemplates: vi.fn() }));

const { setPageStatus } = await import('./changes');

const PAGE = { userId: 'u1', pageId: '0b0f6f0e-1c1d-4e55-9d0a-0f2b8e0f7a11' };
const BY = { via: 'panel', actor: 'owner', note: 'why' };
const end = (status: 'restored' | 'released') => setPageStatus(PAGE, { status }, BY);
/** The takedown is over already, and the page is like this now. */
const alreadyOver = (page: Page | null) => {
  db.endTakedown.mockResolvedValue(null);
  db.findPageOfUser.mockResolvedValue(page);
};

beforeEach(() => vi.clearAllMocks());

describe('ending a takedown', () => {
  it('changes the page and drops the copy visitors get', async () => {
    db.endTakedown.mockResolvedValue({ slug: 'shivam', isLive: true });
    expect(await end('restored')).toEqual({ changed: true });
    expect(expirePublicPages).toHaveBeenCalledWith(PAGE.pageId, ['shivam']);
  });

  it.each([
    ['restored', 'published'],
    ['released', 'unpublished'],
  ] as const)('says that nothing changed when "%s" is sent twice', async (status, now) => {
    alreadyOver({ slug: 'shivam', status: now });
    expect(await end(status)).toEqual({ changed: false });
    // An earlier try may have stopped right before this.
    expect(expirePublicPages).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['restored', 'unpublished'],
    ['released', 'published'],
  ] as const)('refuses "%s" for a page that is %s by now', async (status, now) => {
    alreadyOver({ slug: 'shivam', status: now });
    await expect(end(status)).rejects.toMatchObject({ code: 'conflict' });
  });

  it('does not find a page of another account, or an id that is none', async () => {
    alreadyOver(null);
    await expect(end('released')).rejects.toMatchObject({ code: 'notFound' });
    await expect(setPageStatus({ ...PAGE, pageId: 'x' }, { status: 'released' }, BY)).rejects.toMatchObject({
      code: 'notFound',
    });
  });
});
