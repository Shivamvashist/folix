import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  findDomain: vi.fn(),
  setDomainLive: vi.fn(),
  noteDomainChecked: vi.fn(),
  markDomainHeld: vi.fn(),
  isHostnameLive: vi.fn(),
}));
const access = vi.hoisted(() => ({ isPremium: true }));
vi.mock('server-only', () => ({}));
vi.mock('@folix/db', () => db);
vi.mock('@/server/db', () => ({ db: {} }));
const cache = vi.hoisted(() => ({ expireHost: vi.fn(), expirePublicPages: vi.fn() }));
vi.mock('@/server/portfolio/public-cache', () => cache);
vi.mock('@/server/premium/access', () => ({ getAccess: () => Promise.resolve(access) }));
vi.mock('@/env', () => ({
  env: {
    NEXT_PUBLIC_APP_URL: 'https://folix.example',
    PAGES_DOMAIN: 'folix.example',
    BETTER_AUTH_SECRET: 'x'.repeat(32),
    VERCEL_DOMAINS_TOKEN: 'token',
    VERCEL_PROJECT_ID: 'project',
  },
}));

const { checkDomain } = await import('./check-domain');
const { readName } = await import('./read-name');

/** What the network and the host answer. */
let dns: Record<string, string[]>;
let isMisconfigured: boolean;
let configStatus: number;
let heldAnswer: { status: number; body: object };
let asked: string[];

const OWNER = { userId: 'shivam', portfolioId: 'page' };
const NUMBER = { A: 1, NS: 2, CNAME: 5, TXT: 16 } as const;

beforeEach(() => {
  dns = {};
  isMisconfigured = true;
  configStatus = 200;
  heldAnswer = { status: 200, body: { verified: true } };
  asked = [];
  access.isPremium = true;
  db.findDomain
    .mockReset()
    .mockResolvedValue({ hostname: 'shivam.com', status: 'pending', isResting: false });
  db.noteDomainChecked.mockReset().mockResolvedValue({ hostname: 'shivam.com', isResting: false });
  db.markDomainHeld.mockReset().mockResolvedValue(true);
  db.isHostnameLive.mockReset().mockResolvedValue(false);
  cache.expirePublicPages.mockReset();
  db.setDomainLive.mockReset().mockResolvedValue({ slug: 'shivam', lost: [] });
  vi.stubGlobal('fetch', (input: string | URL, init?: RequestInit) => {
    const url = new URL(input);
    if (url.host === 'cloudflare-dns.com') {
      const type = url.searchParams.get('type') as keyof typeof NUMBER;
      const values = dns[`${type} ${url.searchParams.get('name')}`] ?? [];
      return Promise.resolve(Response.json({ Answer: values.map((data) => ({ type: NUMBER[type], data })) }));
    }
    asked.push(`${init?.method} ${url.pathname}`);
    if (url.pathname.endsWith('/config')) {
      return Promise.resolve(
        Response.json(
          {
            misconfigured: isMisconfigured,
            recommendedIPv4: [
              { rank: 2, value: ['2.2.2.2'] },
              { rank: 1, value: ['1.1.1.1'] },
            ],
            recommendedCNAME: [{ rank: 1, value: 'abc.vercel-dns-017.com.' }],
          },
          { status: configStatus },
        ),
      );
    }
    return Promise.resolve(Response.json(heldAnswer.body, { status: heldAnswer.status }));
  });
});

async function getProof(owner = OWNER) {
  const state = await checkDomain(owner);
  return state?.lines.find((line) => line.id === 'proof')?.value ?? '';
}

describe('checkDomain', () => {
  it('says which lines to add, with the values the host recommends', async () => {
    dns['NS shivam.com'] = ['ns01.domaincontrol.com.'];
    const state = await checkDomain(OWNER);
    expect(state?.provider?.name).toBe('GoDaddy');
    expect(state?.lines).toMatchObject([
      { id: 'page', type: 'A', name: '@', value: '1.1.1.1', state: 'missing' },
      { id: 'proof', type: 'TXT', name: '_folix', state: 'missing' },
      { id: 'www', type: 'CNAME', name: 'www', value: 'abc.vercel-dns-017.com', state: 'missing' },
    ]);
  });

  it('names the lines of a subdomain from what was bought', async () => {
    db.findDomain.mockResolvedValue({ hostname: 'me.shivam.co.in', status: 'pending' });
    expect((await checkDomain(OWNER))?.lines).toMatchObject([
      { id: 'page', type: 'CNAME', name: 'me' },
      { id: 'proof', name: '_folix.me' },
    ]);
  });

  it('never takes a domain that points here without the proof, and asks nothing of the host', async () => {
    isMisconfigured = false;
    dns['A shivam.com'] = ['1.1.1.1'];
    const state = await checkDomain(OWNER);
    expect(state?.status).toBe('pending');
    expect(db.setDomainLive).not.toHaveBeenCalled();
    expect(asked.every((call) => call.startsWith('GET /v6/'))).toBe(true);
  });

  it('does not accept the proof of another account', async () => {
    isMisconfigured = false;
    dns['TXT _folix.shivam.com'] = [`"${await getProof({ ...OWNER, userId: 'somebody-else' })}"`];
    const state = await checkDomain(OWNER);
    expect(state?.lines.find((line) => line.id === 'proof')?.state).toBe('different');
    expect(db.setDomainLive).not.toHaveBeenCalled();
  });

  it('goes live once it is proven and points here, also without www', async () => {
    dns['TXT _folix.shivam.com'] = [`"${await getProof()}"`];
    isMisconfigured = false;
    expect((await checkDomain(OWNER))?.status).toBe('live');
    expect(db.setDomainLive).toHaveBeenCalledWith({}, 'page', 'shivam.com');
    expect(asked.filter((call) => call.startsWith('POST'))).toHaveLength(2);
  });

  it('does not go live without a pass', async () => {
    dns['TXT _folix.shivam.com'] = [`"${await getProof()}"`];
    isMisconfigured = false;
    access.isPremium = false;
    expect((await checkDomain(OWNER))?.status).toBe('pending');
  });

  it('says when something else for the name gets in the way', async () => {
    dns['TXT _folix.shivam.com'] = [`"${await getProof()}"`];
    dns['A shivam.com'] = ['1.1.1.1', '9.9.9.9'];
    expect((await checkDomain(OWNER))?.problem).toBe('conflict');
  });

  it('shows the old value while a line still says something else', async () => {
    dns['A shivam.com'] = ['9.9.9.9'];
    expect((await checkDomain(OWNER))?.lines[0]).toMatchObject({ state: 'different', found: '9.9.9.9' });
  });

  it('asks for one more line when another project has the domain', async () => {
    dns['TXT _folix.shivam.com'] = [`"${await getProof()}"`];
    isMisconfigured = false;
    heldAnswer.body = {
      verified: false,
      verification: [{ type: 'TXT', domain: '_vercel.shivam.com', value: 'vc-domain-verify=x' }],
    };
    const state = await checkDomain(OWNER);
    expect(state?.status).toBe('pending');
    expect(state?.lines.at(-1)).toMatchObject({
      id: 'release',
      name: '_vercel',
      value: 'vc-domain-verify=x',
    });
  });

  it('owns up when the host refuses', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    dns['TXT _folix.shivam.com'] = [`"${await getProof()}"`];
    isMisconfigured = false;
    heldAnswer = { status: 403, body: { error: { code: 'forbidden' } } };
    expect((await checkDomain(OWNER))?.problem).toBe('refused');
    expect(db.setDomainLive).not.toHaveBeenCalled();
  });

  it('writes down that it asks the host for a domain, before it does', async () => {
    dns['TXT _folix.shivam.com'] = [`"${await getProof()}"`];
    db.markDomainHeld.mockImplementation(() => {
      expect(asked.some((call) => call.startsWith('POST'))).toBe(false);
      return Promise.resolve(true);
    });
    await checkDomain(OWNER);
    expect(db.markDomainHeld).toHaveBeenCalledWith({}, 'page', 'shivam.com');
    expect(asked.some((call) => call.startsWith('POST'))).toBe(true);
  });

  it('lets go of a domain that was removed while it was being added', async () => {
    dns['TXT _folix.shivam.com'] = [`"${await getProof()}"`];
    isMisconfigured = false;
    db.setDomainLive.mockResolvedValue(null);
    db.findDomain
      .mockResolvedValueOnce({ hostname: 'shivam.com', status: 'pending', isResting: false })
      .mockResolvedValue(null);
    expect(await checkDomain(OWNER)).toBeNull();
    expect(asked.filter((call) => call.startsWith('DELETE'))).toHaveLength(2);
  });

  it('never calls settings wrong when the host gives no answer', async () => {
    configStatus = 403;
    await expect(checkDomain(OWNER)).rejects.toThrow('403');
    db.findDomain.mockResolvedValue({ hostname: 'shivam.com', status: 'live', isResting: false });
    await expect(checkDomain(OWNER)).rejects.toThrow('403');
    expect(db.noteDomainChecked).not.toHaveBeenCalled();
  });

  it('notices that a live one has stopped leading here, and refreshes the page when that counts', async () => {
    const live = { hostname: 'shivam.com', status: 'live', isResting: false };
    db.findDomain.mockResolvedValue(live);
    dns['A shivam.com'] = ['9.9.9.9'];
    expect(await checkDomain(OWNER)).toMatchObject({
      status: 'live',
      isBroken: true,
      lines: [{ id: 'page', state: 'different', found: '9.9.9.9' }],
    });
    expect(db.noteDomainChecked).toHaveBeenLastCalledWith({}, 'page', 'shivam.com', true);
    expect(cache.expirePublicPages).not.toHaveBeenCalled();

    db.noteDomainChecked.mockResolvedValue({ ...live, isResting: true });
    await checkDomain(OWNER);
    expect(cache.expirePublicPages).toHaveBeenCalledOnce();
    expect(asked.every((call) => call.startsWith('GET /v6/'))).toBe(true);
  });

  it('has nothing to repair for a live one that works', async () => {
    isMisconfigured = false;
    db.findDomain.mockResolvedValue({ hostname: 'shivam.com', status: 'live', isResting: false });
    expect(await checkDomain(OWNER)).toMatchObject({ isBroken: false, lines: [], problem: null });
  });
});

describe('readName', () => {
  it.each([
    'folix.example',
    'x.folix.example',
    'co.in',
    'shivam.github.io',
    'my.vercel.app',
    'shivam.localhost',
    'a.invalid',
  ])('refuses %s', (typed) => expect(readName(typed).ok).toBe(false));
  it('splits what was bought from what stands before it', () => {
    expect(readName('https://me.shivam.co.in/')).toEqual({
      ok: true,
      name: { hostname: 'me.shivam.co.in', bought: 'shivam.co.in', before: 'me' },
    });
  });
});
