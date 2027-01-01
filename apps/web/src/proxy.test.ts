import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/env', () => ({
  env: { NEXT_PUBLIC_APP_URL: 'https://folix.example', PAGES_DOMAIN: 'folix.example' },
}));
const { proxy } = await import('./proxy');

const goTo = (url: string) =>
  proxy(new NextRequest(url, { headers: { host: new URL(url).host } })).headers.get('location');

describe('proxy', () => {
  it('leads www to the same place at Folix', () => {
    expect(goTo('https://www.folix.example/login?next=%2Fapp')).toBe(
      'https://folix.example/login?next=%2Fapp',
    );
  });

  it.each(['//evil.example/x', '///evil.example', '/\\\\evil.example', '//evil.example@folix.example'])(
    'never leads to another site: %s',
    (path) => expect(new URL(goTo(`https://www.folix.example${path}`) ?? '').host).toBe('folix.example'),
  );

  it.each(['/%ff', '/%E0%A4%A', '/report/%ff%fe'])('refuses a path nobody can read: %s', (path) => {
    for (const host of ['folix.example', 'shivam.com']) {
      expect(proxy(new NextRequest(`https://${host}${path}`, { headers: { host } })).status).toBe(400);
    }
  });

  it('lets names in any language through', () => {
    const request = new NextRequest('https://folix.example/%E0%A4%B6%E0%A4%BF', {
      headers: { host: 'folix.example' },
    });
    expect(proxy(request).status).toBe(200);
  });

  it('leads any other path at somebody’s address to their page there', () => {
    expect(goTo('https://shivam.com//evil.example')).toBe('https://shivam.com/');
  });
});
