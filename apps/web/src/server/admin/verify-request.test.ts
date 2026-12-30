import { createHash, generateKeyPairSync, type KeyObject, sign } from 'node:crypto';

import {
  ADMIN_HEADERS,
  ADMIN_MAX_BODY_BYTES,
  toSigningPath,
  toSigningText,
} from '@folix/schema/admin-signature';
import { describe, expect, it, vi } from 'vitest';

import type { AdminKey } from '@/lib/admin-keys';

import { verifyAdminRequest } from './verify-request';

vi.mock('server-only', () => ({}));

const ORIGIN = 'https://folix.test';
const NOW = new Date('2026-12-30T10:00:00Z');
const NONCE = 'n'.repeat(22);

function makeKey(id: string): { key: AdminKey; secret: KeyObject } {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const { x = '' } = publicKey.export({ format: 'jwk' });
  return { key: { id, scope: 'full', publicKey: x }, secret: privateKey };
}

const panel = makeKey('panel');
const other = makeKey('other');

type Options = {
  method?: string;
  path?: string;
  body?: string;
  origin?: string;
  time?: number;
  signer?: KeyObject;
  /** Changed after signing. */
  sent?: { method?: string; path?: string; body?: string; headers?: Record<string, string> };
};

function makeRequest(options: Options = {}): Request {
  const { method = 'PUT', path = '/api/admin/v1/users/u1/status', body = '{"a":1}' } = options;
  const parts = {
    method,
    origin: options.origin ?? ORIGIN,
    path: toSigningPath(new URL(path, ORIGIN)),
    bodyHash: createHash('sha256').update(body).digest('hex'),
    time: String(options.time ?? NOW.getTime() / 1000),
    nonce: NONCE,
    key: 'panel',
    actor: 'owner',
  };
  const signature = sign(null, Buffer.from(toSigningText(parts)), options.signer ?? panel.secret);
  const sentMethod = options.sent?.method ?? method;
  return new Request(`${ORIGIN}${options.sent?.path ?? path}`, {
    method: sentMethod,
    body: sentMethod === 'GET' ? undefined : (options.sent?.body ?? body),
    headers: {
      [ADMIN_HEADERS.key]: parts.key,
      [ADMIN_HEADERS.time]: parts.time,
      [ADMIN_HEADERS.nonce]: parts.nonce,
      [ADMIN_HEADERS.actor]: parts.actor,
      [ADMIN_HEADERS.signature]: signature.toString('base64url'),
      ...options.sent?.headers,
    },
  });
}

const check = (options?: Options) =>
  verifyAdminRequest(makeRequest(options), { keys: [panel.key, other.key], origin: ORIGIN, now: NOW });

describe('verifyAdminRequest', () => {
  it('lets a signed request in, with and without a body', async () => {
    expect(await check()).toEqual({ key: panel.key, actor: 'owner', nonce: NONCE, body: '{"a":1}' });
    const get = { method: 'GET', path: '/api/admin/v1/users?search=a%20b%26c&limit=5', body: '' };
    expect(await check(get)).toMatchObject({ body: '' });
  });

  it('does not mind how a space or a bracket is written on the way', async () => {
    const path = '/api/admin/v1/users?search=a%20(b)%20%C3%A9';
    const sent = { path: '/api/admin/v1/users?search=a+%28b%29+%C3%A9' };
    expect(await check({ method: 'GET', body: '', path, sent })).toHaveProperty('key');
  });

  it.each<[string, Options, string]>([
    ['another method', { sent: { method: 'POST' } }, 'signature'],
    ['another path', { sent: { path: '/api/admin/v1/users/u2/status' } }, 'signature'],
    ['another query', { sent: { path: '/api/admin/v1/users/u1/status?x=1' } }, 'signature'],
    ['another body', { sent: { body: '{"a":2}' } }, 'signature'],
    ['a request for another site', { origin: 'https://staging.test' }, 'signature'],
    ['a key that is not ours', { signer: makeKey('panel').secret }, 'signature'],
    ['one of our keys under the name of another', { signer: other.secret }, 'signature'],
    ['another person', { sent: { headers: { [ADMIN_HEADERS.actor]: 'someone' } } }, 'signature'],
    ['another nonce', { sent: { headers: { [ADMIN_HEADERS.nonce]: 'm'.repeat(22) } } }, 'signature'],
    ['a newer time', { time: 1, sent: { headers: { [ADMIN_HEADERS.time]: '1798624800' } } }, 'signature'],
    ['an old time', { time: NOW.getTime() / 1000 - 61 }, 'time'],
    ['a time ahead', { time: NOW.getTime() / 1000 + 61 }, 'time'],
    ['a key nobody knows', { sent: { headers: { [ADMIN_HEADERS.key]: 'nobody' } } }, 'unknown key'],
    ['no signature', { sent: { headers: { [ADMIN_HEADERS.signature]: '' } } }, 'headers'],
    ['a short nonce', { sent: { headers: { [ADMIN_HEADERS.nonce]: 'x' } } }, 'headers'],
    ['an email as the person', { sent: { headers: { [ADMIN_HEADERS.actor]: 'a@example.com' } } }, 'headers'],
    ['a browser', { sent: { headers: { origin: ORIGIN } } }, 'browser'],
    ['a cookie', { sent: { headers: { cookie: 'a=b' } } }, 'browser'],
    ['too much in it', { body: 'x'.repeat(ADMIN_MAX_BODY_BYTES + 1) }, 'body too large'],
  ])('refuses %s', async (_, options, refusal) => {
    expect(await check(options)).toEqual({ refusal });
  });

  it('allows the clocks to be a minute apart, and nothing without a key', async () => {
    expect(await check({ time: NOW.getTime() / 1000 - 60 })).toHaveProperty('key');
    expect(await verifyAdminRequest(makeRequest(), { keys: [], origin: ORIGIN, now: NOW })).toEqual({
      refusal: 'unknown key',
    });
  });
});
