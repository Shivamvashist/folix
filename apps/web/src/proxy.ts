import { type NextRequest, NextResponse } from 'next/server';

import { getHostPageRoute } from '@/config/routes';
import { env } from '@/env';
import { routeByHost, toBareHost } from '@/lib/route-by-host';

const APP_URL = env.NEXT_PUBLIC_APP_URL;
const HOSTS = { appHost: toBareHost(new URL(APP_URL).host), pagesDomain: env.PAGES_DOMAIN ?? null };

/** `/site/...` is how a page is found by its name. Nobody has to see it at our own address. */
const INNER_PATH = /^\/site(?:\/|$)/;

/** Whether a path can be read at all. `/%ff` cannot, and a page that is asked for it would fail. */
function isReadable(path: string): boolean {
  try {
    decodeURIComponent(path);
    return true;
  } catch {
    return false;
  }
}

/** The same place at Folix. Set on our own address, because `//evil.com` as a path would name another site. */
function toAppUrl({ nextUrl }: NextRequest): URL {
  const url = new URL(APP_URL);
  url.pathname = nextUrl.pathname.replace(/^[/\\]+/, '/');
  url.search = nextUrl.search;
  return url;
}

/**
 * Looks at the name a request came to, and at nothing else: no database, no session. Who may see what is
 * decided where it is read (docs/engineering/addresses.md).
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!isReadable(pathname)) return new NextResponse(null, { status: 400 });
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const route = routeByHost(host, pathname, HOSTS);

  switch (route.kind) {
    case 'app':
      return INNER_PATH.test(pathname) ? new NextResponse(null, { status: 404 }) : NextResponse.next();
    case 'page':
      return NextResponse.rewrite(new URL(getHostPageRoute(route.host), request.url));
    case 'pass':
      return NextResponse.next();
    case 'robots':
      return new NextResponse('User-agent: *\nAllow: /\n', { headers: { 'Content-Type': 'text/plain' } });
    case 'manifest':
      // Every page names one. An empty one installs nothing, and least of all Folix.
      return Response.json({}, { headers: { 'Content-Type': 'application/manifest+json' } });
    case 'missing':
      return new NextResponse(null, { status: 404 });
    case 'toPage':
      // By the name in the browser: this server may know itself by another.
      return NextResponse.redirect(new URL('/', `${request.nextUrl.protocol}//${host}`), 307);
    case 'toApp':
      return NextResponse.redirect(toAppUrl(request), 307);
  }
}

export const config = {
  // Everything but files that are the same for everybody.
  matcher: ['/((?!_next/static|_next/image|avatars/|images/).*)'],
};
