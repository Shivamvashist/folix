// Signs one request to the admin API, sends it and prints the answer. For trying it out, and an example
// of what the admin panel's server does.
//
//   $env:FOLIX_ADMIN_KEY_ID = 'panel'; $env:FOLIX_ADMIN_PRIVATE_KEY = '...'
//   pnpm admin:call GET overview
//   pnpm admin:call GET "users?search=shivam"
//   pnpm admin:call PUT templates/kiln '{\"isLive\":false,\"note\":\"Broken on phones\"}'
//
// It calls http://localhost:3000 unless FOLIX_URL says otherwise.
import console from 'node:console';
import { createHash, createPrivateKey, randomBytes, sign } from 'node:crypto';
import process from 'node:process';
import { URL } from 'node:url';

import {
  ADMIN_API_PATH,
  ADMIN_HEADERS,
  toSigningPath,
  toSigningText,
} from '../packages/schema/src/admin-signature.ts';

const [method = 'GET', path = '', body = ''] = process.argv.slice(2);
const { FOLIX_ADMIN_KEY_ID: key, FOLIX_ADMIN_PRIVATE_KEY: secret, FOLIX_URL } = process.env;
if (!key || !secret) {
  console.error('Set FOLIX_ADMIN_KEY_ID and FOLIX_ADMIN_PRIVATE_KEY first (pnpm admin:keys makes them).');
  process.exit(1);
}

if (body) {
  try {
    JSON.parse(body);
  } catch {
    // Windows PowerShell takes plain quotes away: write \" for each one.
    console.error(`The body is not JSON as it arrived here: ${body}`);
    process.exit(1);
  }
}

const url = new URL(`${ADMIN_API_PATH}${path ? `/${path}` : ''}`, FOLIX_URL ?? 'http://localhost:3000');
const parts = {
  method,
  origin: url.origin,
  path: toSigningPath(url),
  bodyHash: createHash('sha256').update(body).digest('hex'),
  time: String(Math.floor(Date.now() / 1000)),
  nonce: randomBytes(18).toString('base64url'),
  key,
  actor: 'admin-call',
};
const privateKey = createPrivateKey({
  key: Buffer.from(secret, 'base64url'),
  format: 'der',
  type: 'pkcs8',
});
const response = await fetch(url, {
  method,
  body: body || undefined,
  // A redirect would carry the signature somewhere else.
  redirect: 'error',
  headers: {
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    [ADMIN_HEADERS.key]: parts.key,
    [ADMIN_HEADERS.time]: parts.time,
    [ADMIN_HEADERS.nonce]: parts.nonce,
    [ADMIN_HEADERS.actor]: parts.actor,
    [ADMIN_HEADERS.signature]: sign(null, Buffer.from(toSigningText(parts)), privateKey).toString(
      'base64url',
    ),
  },
});
console.warn(response.status, response.headers.get('x-request-id') ?? '');
console.warn(JSON.stringify(await response.json(), null, 2));
