import 'server-only';

import { createHash, createPublicKey, verify } from 'node:crypto';

import {
  ADMIN_CLOCK_SKEW_SECONDS,
  ADMIN_HEADER_PATTERNS,
  ADMIN_HEADERS,
  ADMIN_MAX_BODY_BYTES,
  toSigningPath,
  toSigningText,
} from '@folix/schema/admin-signature';

import type { AdminKey } from '@/lib/admin-keys';

export type VerifiedRequest = { key: AdminKey; actor: string; nonce: string; body: string };
/** Why a request was refused. For our own log: the caller only learns that it was. */
export type Refusal = { refusal: string };

type Options = { keys: readonly AdminKey[]; origin: string; now: Date };

/** The body, or null as soon as it is longer than allowed, whatever its length header claims. */
async function readBody(request: Request): Promise<Buffer | null> {
  if (!request.body) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(chunks);
    size += value.byteLength;
    if (size > ADMIN_MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
}

function isSignedBy(publicKey: string, text: string, signature: string): boolean {
  try {
    const key = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: publicKey }, format: 'jwk' });
    return verify(null, Buffer.from(text), key, Buffer.from(signature, 'base64url'));
  } catch {
    return false;
  }
}

/**
 * Whether the admin panel sent this very request, just now. Everything that costs nothing is checked
 * first, and nothing here reaches the database, so a stranger cannot make us work. Whether the request
 * was used before is checked by the caller, as only the database knows.
 */
export async function verifyAdminRequest(
  request: Request,
  { keys, origin, now }: Options,
): Promise<VerifiedRequest | Refusal> {
  // The panel's server sends neither. A browser does, and has no business here.
  if (request.headers.has('origin') || request.headers.has('cookie')) return { refusal: 'browser' };

  const read = (name: keyof typeof ADMIN_HEADERS) => {
    const value = request.headers.get(ADMIN_HEADERS[name]) ?? '';
    return ADMIN_HEADER_PATTERNS[name].test(value) ? value : null;
  };
  const [keyId, time, nonce, actor, signature] = [
    read('key'),
    read('time'),
    read('nonce'),
    read('actor'),
    read('signature'),
  ];
  if (!keyId || !time || !nonce || !actor || !signature) return { refusal: 'headers' };

  const key = keys.find((candidate) => candidate.id === keyId);
  if (!key) return { refusal: 'unknown key' };
  if (Math.abs(now.getTime() / 1000 - Number(time)) > ADMIN_CLOCK_SKEW_SECONDS) return { refusal: 'time' };

  const body = await readBody(request);
  if (!body) return { refusal: 'body too large' };

  const text = toSigningText({
    method: request.method,
    // From our own settings: the host in a request is whatever the sender wrote.
    origin,
    path: toSigningPath(new URL(request.url)),
    bodyHash: createHash('sha256').update(body).digest('hex'),
    time,
    nonce,
    key: key.id,
    actor,
  });
  if (!isSignedBy(key.publicKey, text, signature)) return { refusal: 'signature' };
  return { key, actor, nonce, body: body.toString('utf8') };
}
