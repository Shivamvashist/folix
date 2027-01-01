type Header = { key: string; value: string };

type PolicyOptions = {
  isDevelopment: boolean;
  /** Whether the site itself is served over https. A local production build is not. */
  isHttps: boolean;
};

/**
 * What a page may load and where it may send things: this site only. A script, style, picture or
 * form aimed at any other address is refused by the browser.
 *
 * `'unsafe-inline'` stays for scripts and styles. Next.js puts each page's data in inline scripts,
 * and marking them one by one needs every page rendered per request, which would undo the caching
 * that keeps public pages fast (docs/decisions, 189). User text is never rendered as HTML.
 */
export function getContentSecurityPolicy({ isDevelopment, isHttps }: PolicyOptions, frameAncestors: string) {
  return [
    "default-src 'self'",
    // React rebuilds server errors with eval, in development only.
    `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ''}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${isDevelopment ? ' ws:' : ''}`,
    // The editor shows the owner's draft in a frame.
    "frame-src 'self'",
    `frame-ancestors ${frameAncestors}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(isHttps ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

/** Sent with every response. */
export function getSecurityHeaders(options: PolicyOptions): Header[] {
  return [
    { key: 'Content-Security-Policy', value: getContentSecurityPolicy(options, "'none'") },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=()',
    },
  ];
}

/** At our own address: https for two years, for every name under it too. */
export const OWN_TRANSPORT_HEADER: Header = {
  key: 'Strict-Transport-Security',
  value: 'max-age=63072000; includeSubDomains; preload',
};

/**
 * At somebody's own domain: a week, and for that name only. It is theirs, so we promise nothing about its
 * other names, or about the day they take it elsewhere.
 */
export const GUEST_TRANSPORT_HEADER: Header = { key: 'Strict-Transport-Security', value: 'max-age=604800' };

/** For the one page that may be framed, and only by this site. Replaces the two above. */
export function getFramedPageHeaders(options: PolicyOptions): Header[] {
  return [
    { key: 'Content-Security-Policy', value: getContentSecurityPolicy(options, "'self'") },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  ];
}
