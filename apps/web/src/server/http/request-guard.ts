import 'server-only';

/**
 * Whether a request that changes something was sent by one of our own pages. Browsers say where a
 * request comes from and a page cannot fake it. The session cookie is not sent along from other sites
 * anyway: this is the second lock, and it also covers addresses next to ours. A client that is not a
 * browser sends neither header, and has no session to misuse.
 */
export function isFromOwnPage(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin) {
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
    return URL.canParse(origin) && new URL(origin).host === host;
  }
  const site = request.headers.get('sec-fetch-site');
  return site === null || site === 'same-origin';
}

/** The body as text, or null when it is longer than `maxBytes`. Stops reading as soon as it is. */
export async function readSmallBody(request: Request, maxBytes: number): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}
