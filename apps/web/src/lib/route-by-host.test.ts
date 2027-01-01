import { describe, expect, it } from 'vitest';

import { routeByHost } from './route-by-host';

const HOSTS = { appHost: 'folix.example', pagesDomain: 'folix.example' };
const kind = (host: string | null, path = '/', hosts: Parameters<typeof routeByHost>[2] = HOSTS) =>
  routeByHost(host, path, hosts).kind;

describe('routeByHost', () => {
  it.each([
    'folix.example',
    'FOLIX.example:443',
    'folix-git-x.vercel.app',
    'localhost:3000',
    '127.0.0.1:3000',
    '[::1]:3000',
    null,
  ])('leaves Folix itself alone at %s', (host) => {
    expect(kind(host)).toBe('app');
    expect(kind(host, '/app/settings')).toBe('app');
  });

  it('shows the page at a subdomain and at a domain', () => {
    expect(routeByHost('Shivam.folix.example', '/', HOSTS)).toEqual({
      kind: 'page',
      host: 'shivam.folix.example',
    });
    expect(routeByHost('shivam.com:3000', '/', HOSTS)).toEqual({ kind: 'page', host: 'shivam.com' });
  });

  it.each(['/app', '/login', '/shivam', '/site/other.com', '/report/shivam', '/wp-admin'])(
    'has nothing of Folix at somebody’s address: %s',
    (path) => {
      expect(kind('shivam.com', path)).toBe('toPage');
      expect(kind('shivam.folix.example', path)).toBe('toPage');
    },
  );

  it.each([
    '/api/auth/get-session',
    '/api/app/overview',
    '/api/admin/v1/stats',
    '/api/views/x',
    '/favicon.ico',
    '/sitemap.xml',
  ])('answers %s with nothing there', (path) => expect(kind('shivam.com', path)).toBe('missing'));

  it('lets a visit be counted, and crawlers in', () => {
    expect(kind('shivam.com', '/api/views')).toBe('pass');
    expect(kind('shivam.com', '/robots.txt')).toBe('robots');
  });

  it.each(['www.folix.example', 'api.folix.example', 'a.b.folix.example', '-x.folix.example'])(
    'sends %s to Folix',
    (host) => expect(kind(host)).toBe('toApp'),
  );

  it('knows a pages domain that is not the one Folix lives at', () => {
    const hosts = { appHost: 'folix.example', pagesDomain: 'pages.example' };
    expect(kind('pages.example', '/', hosts)).toBe('toApp');
    expect(kind('shivam.pages.example', '/', hosts)).toBe('page');
    expect(kind('notpages.example', '/', hosts)).toBe('page');
  });

  it('knows its own name with and without www, whatever the pages domain is', () => {
    for (const pagesDomain of [null, 'pages.example', 'folix.example']) {
      expect(kind('www.folix.example', '/login', { appHost: 'folix.example', pagesDomain })).toBe('toApp');
      expect(kind('folix.example', '/login', { appHost: 'www.folix.example', pagesDomain })).toBe('toApp');
      expect(kind('www.folix.example', '/', { appHost: 'www.folix.example', pagesDomain })).toBe('app');
    }
  });

  it('works without subdomains', () => {
    const hosts = { appHost: 'folix.example', pagesDomain: null };
    expect(kind('shivam.com', '/', hosts)).toBe('page');
  });
});
