import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';

import { ADMIN_HEADERS, toSigningText } from '@folix/schema/admin-signature';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

const ORIGIN = 'https://folix.test';
const state = vi.hoisted(() => ({
  env: { NEXT_PUBLIC_APP_URL: 'https://folix.test', ADMIN_API_KEYS: undefined as string | undefined },
  nonces: new Set<string>(),
  isAllowed: true,
}));

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({ env: state.env }));
vi.mock('@/server/db', () => ({ db: {} }));
vi.mock('@folix/db', () => ({
  consumeNonce: (_: unknown, nonce: string) => {
    const isNew = !state.nonces.has(nonce);
    state.nonces.add(nonce);
    return Promise.resolve(isNew);
  },
}));
vi.mock('@/server/rate-limit/rate-limit', () => ({
  checkRateLimit: () => Promise.resolve({ isAllowed: state.isAllowed, retryAfterSeconds: 9 }),
  getRetryHeaders: () => ({ 'Retry-After': '9' }),
}));

const { defineEndpoint, handleAdminRequest } = await import('./admin-door');

const change = vi.fn();
const ENDPOINTS = [
  defineEndpoint({
    method: 'GET',
    path: 'things/:id',
    input: z.strictObject({ limit: z.coerce.number().optional() }),
    output: z.object({ id: z.string() }),
    // A column nobody meant to send.
    run: (_, { params }) => Promise.resolve({ id: params.id ?? '', password: 'secret' }),
  }),
  defineEndpoint({
    method: 'PUT',
    path: 'things/:id',
    input: z.strictObject({ note: z.string() }),
    output: z.object({ changed: z.boolean() }),
    run: (input, { by }) => {
      change(input, by);
      return Promise.resolve({ changed: true });
    },
  }),
  defineEndpoint({
    method: 'GET',
    path: 'broken',
    input: z.strictObject({}),
    output: z.object({}),
    run: () => Promise.reject(new Error('password=hunter2')),
  }),
];

const pairs = { panel: generateKeyPairSync('ed25519'), charts: generateKeyPairSync('ed25519') };
const publicOf = (name: keyof typeof pairs) => pairs[name].publicKey.export({ format: 'jwk' }).x ?? '';

function makeRequest(method: string, path: string, body = '', key: keyof typeof pairs = 'panel') {
  const parts = {
    method,
    origin: ORIGIN,
    path: `/api/admin/v1${path}`,
    bodyHash: createHash('sha256').update(body).digest('hex'),
    time: String(Math.floor(Date.now() / 1000)),
    nonce: randomBytes(18).toString('base64url'),
    key,
    actor: 'owner',
  };
  return new Request(`${ORIGIN}${parts.path}`, {
    method,
    body: body || undefined,
    headers: {
      [ADMIN_HEADERS.key]: key,
      [ADMIN_HEADERS.time]: parts.time,
      [ADMIN_HEADERS.nonce]: parts.nonce,
      [ADMIN_HEADERS.actor]: parts.actor,
      [ADMIN_HEADERS.signature]: sign(
        null,
        Buffer.from(toSigningText(parts)),
        pairs[key].privateKey,
      ).toString('base64url'),
    },
  });
}

const send = async (request: Request) => {
  const response = await handleAdminRequest(request, ENDPOINTS);
  return { response, status: response.status, body: await response.json() };
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockReturnValue();
  vi.spyOn(console, 'error').mockReturnValue();
  change.mockClear();
  state.isAllowed = true;
  state.env.ADMIN_API_KEYS = `panel:full:${publicOf('panel')},charts:read:${publicOf('charts')}`;
});

describe('the admin door', () => {
  it('is not there without keys, also for a request that is signed', async () => {
    state.env.ADMIN_API_KEYS = undefined;
    expect((await send(makeRequest('GET', '/things/a'))).status).toBe(404);
  });

  it('answers with what the contract names and nothing else, and is never kept', async () => {
    const { response, status, body } = await send(makeRequest('GET', '/things/a?limit=5'));
    expect({ status, body }).toEqual({ status: 200, body: { id: 'a' } });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('gives a stranger the same answer wherever they knock', async () => {
    const answers = await Promise.all(
      [
        ['GET', '/things/a'],
        ['PUT', '/things/a'],
        ['GET', '/nowhere'],
        ['OPTIONS', ''],
      ].map(([method, path]) => send(new Request(`${ORIGIN}/api/admin/v1${path}`, { method }))),
    );
    expect(new Set(answers.map(({ status, body }) => `${status} ${body.error.message}`)).size).toBe(1);
    expect(answers[0]?.status).toBe(401);
  });

  it('takes a request once', async () => {
    const request = makeRequest('PUT', '/things/a', '{"note":"why"}');
    const copy = request.clone();
    expect((await send(request)).status).toBe(200);
    expect((await send(copy)).status).toBe(401);
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith(
      { note: 'why' },
      { via: 'panel', actor: 'owner', requestId: expect.any(String) },
    );
  });

  it('lets a key that can only read change nothing', async () => {
    expect((await send(makeRequest('GET', '/things/a', '', 'charts'))).status).toBe(200);
    expect((await send(makeRequest('PUT', '/things/a', '{"note":"why"}', 'charts'))).status).toBe(403);
    expect(change).not.toHaveBeenCalled();
  });

  it('refuses what it does not understand', async () => {
    expect((await send(makeRequest('GET', '/nowhere'))).status).toBe(404);
    expect((await send(makeRequest('GET', '/things/a/b'))).status).toBe(404);
    expect((await send(makeRequest('GET', '/things/..%2Fb'))).status).toBe(404);
    expect((await send(makeRequest('POST', '/things/a', '{}'))).status).toBe(405);
    expect((await send(makeRequest('GET', '/things/a?extra=1'))).status).toBe(400);
    expect((await send(makeRequest('PUT', '/things/a', 'not json'))).status).toBe(400);
    expect((await send(makeRequest('PUT', '/things/a', '{"note":"x","isAdmin":true}'))).status).toBe(400);
    expect(change).not.toHaveBeenCalled();
  });

  it('slows down, and says for how long', async () => {
    state.isAllowed = false;
    const { response, status } = await send(makeRequest('GET', '/things/a'));
    expect(status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('9');
  });

  it('keeps what went wrong to itself', async () => {
    const { status, body } = await send(makeRequest('GET', '/broken'));
    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain('hunter2');
  });
});
