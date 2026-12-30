/**
 * How the admin panel signs a request, and what Folix checks. The same few lines run on both sides, so
 * they are kept free of any library: copy this file into the panel (docs/engineering/admin-api.md).
 */

export const ADMIN_API_PATH = '/api/admin/v1';

/** How far the clocks of the two servers may be apart. A request older than this is refused. */
export const ADMIN_CLOCK_SKEW_SECONDS = 60;
export const ADMIN_MAX_BODY_BYTES = 16 * 1024;

export const ADMIN_HEADERS = {
  /** Which key signed. */
  key: 'x-admin-key',
  /** Seconds since 1970, as the panel's clock has it. */
  time: 'x-admin-time',
  /** Random, 22 to 64 letters. Each one works once. */
  nonce: 'x-admin-nonce',
  /** Who pressed the button in the panel: an id, never an email address. */
  actor: 'x-admin-actor',
  /** The Ed25519 signature of `toSigningText`, in base64url. */
  signature: 'x-admin-signature',
} as const;

export const ADMIN_HEADER_PATTERNS = {
  key: /^[a-z0-9-]{2,32}$/,
  time: /^\d{10}$/,
  nonce: /^[A-Za-z0-9_-]{22,64}$/,
  actor: /^[A-Za-z0-9._:-]{2,64}$/,
  signature: /^[A-Za-z0-9_-]{86}$/,
} as const;

export type SignedParts = {
  method: string;
  /** Scheme and host of the project the request is for. A request for one site is no good on another. */
  origin: string;
  /** The path with its query, as `toSigningPath` writes it. */
  path: string;
  /** SHA-256 of the body in lower case hex. Of nothing, when there is no body. */
  bodyHash: string;
  time: string;
  nonce: string;
  key: string;
  actor: string;
};

/**
 * The path and query of an address in one fixed spelling. A space can travel as `%20` or as `+`, and a
 * server on the way may turn one into the other, so both sides write it anew. Use each name once.
 */
export function toSigningPath(url: URL): string {
  const query = new URLSearchParams(url.search).toString();
  return query === '' ? url.pathname : `${url.pathname}?${query}`;
}

/** What is signed: every part that matters, one to a line. None of them can hold a line break. */
export function toSigningText(parts: SignedParts): string {
  return [
    'admin-v1',
    parts.method.toUpperCase(),
    parts.origin,
    parts.path,
    parts.bodyHash,
    parts.time,
    parts.nonce,
    parts.key,
    parts.actor,
  ].join('\n');
}
