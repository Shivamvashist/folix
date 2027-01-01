import { isReservedSlug, SLUG_PATTERN } from '@folix/schema';

/** What to do with a request, decided by the name it came to. */
export type HostRoute =
  /** Folix itself: nothing changes. */
  | { kind: 'app' }
  /** Somebody's page, at an address of its own. */
  | { kind: 'page'; host: string }
  /** What the page needs to work: counting a visit. */
  | { kind: 'pass' }
  | { kind: 'robots' }
  | { kind: 'manifest' }
  | { kind: 'missing' }
  /** Any other path at somebody's address leads to their page. */
  | { kind: 'toPage' }
  /** A name of ours that is nobody's page, such as `www`. */
  | { kind: 'toApp' };

type Hosts = {
  /** Where Folix lives. */
  appHost: string;
  /** The domain whose subdomains are pages, when there is one. */
  pagesDomain: string | null;
};

/** Files a browser or a crawler asks every site for. Ours would be the wrong ones. */
const ASKED_OF_EVERY_SITE = /^\/(?:favicon\.ico|sitemap\.xml|\.well-known\/.*)$/;

/** The name without the port, in lower case. */
export function toBareHost(host: string | null): string {
  return (host ?? '').toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
}

const withoutWww = (host: string): string => host.replace(/^www\./, '');

function isOurs(host: string, { appHost }: Hosts): boolean {
  return (
    host === appHost ||
    host === '' ||
    host === 'localhost' ||
    // Every deployment also has an address of Vercel's own. Nobody can connect one of those as theirs.
    host.endsWith('.vercel.app') ||
    // A network address, in a test or a health check.
    /^(?:[\d.]+|\[.*\])$/.test(host)
  );
}

/**
 * At Folix's own address everything is as it was. At any other there is one page and nothing else: no
 * sign-in, no app, no other page. So an address that belongs to somebody never acts as Folix.
 */
export function routeByHost(rawHost: string | null, path: string, hosts: Hosts): HostRoute {
  const host = toBareHost(rawHost);
  if (isOurs(host, hosts)) return { kind: 'app' };

  const { appHost, pagesDomain } = hosts;
  // Folix with "www" in front, or without it where Folix lives at the one with.
  if (withoutWww(host) === withoutWww(appHost)) return { kind: 'toApp' };
  if (pagesDomain && (host === pagesDomain || host.endsWith(`.${pagesDomain}`))) {
    const label = host.slice(0, -pagesDomain.length - 1);
    if (!SLUG_PATTERN.test(label) || isReservedSlug(label)) return { kind: 'toApp' };
  }

  if (path === '/') return { kind: 'page', host };
  if (path === '/api/views') return { kind: 'pass' };
  if (path === '/robots.txt') return { kind: 'robots' };
  if (path === '/manifest.webmanifest') return { kind: 'manifest' };
  if (ASKED_OF_EVERY_SITE.test(path) || path.startsWith('/api/')) return { kind: 'missing' };
  return { kind: 'toPage' };
}
