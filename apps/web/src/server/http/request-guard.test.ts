import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { isFromOwnPage, readSmallBody } from './request-guard';

const from = (headers: Record<string, string>) =>
  isFromOwnPage(new Request('https://folix.example/api/views', { method: 'POST', headers }));

describe('isFromOwnPage', () => {
  it('accepts our own pages, also behind a proxy', () => {
    expect(from({ origin: 'https://folix.example', host: 'folix.example' })).toBe(true);
    expect(
      from({ origin: 'https://folix.example', host: 'internal', 'x-forwarded-host': 'folix.example' }),
    ).toBe(true);
  });

  it('refuses another site, an address next to ours, and no address at all', () => {
    expect(from({ origin: 'https://evil.example', host: 'folix.example' })).toBe(false);
    expect(from({ origin: 'https://someone.folix.example', host: 'folix.example' })).toBe(false);
    expect(from({ origin: 'null', host: 'folix.example' })).toBe(false);
    expect(from({ host: 'folix.example', 'sec-fetch-site': 'cross-site' })).toBe(false);
  });
});

describe('readSmallBody', () => {
  const request = (body: string, headers?: Record<string, string>) =>
    new Request('https://folix.example', { method: 'POST', body, headers });

  it('reads what fits', async () => {
    expect(await readSmallBody(request('Shivam'), 10)).toBe('Shivam');
  });

  it('stops at the limit, whatever the request says about its size', async () => {
    expect(await readSmallBody(request('x'.repeat(11)), 10)).toBeNull();
    expect(await readSmallBody(request('x', { 'content-length': '999' }), 10)).toBeNull();
  });
});
