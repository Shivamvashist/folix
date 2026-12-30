// Gives or takes the admin role, which opens /app/moderation.
//
//   pnpm admin:grant you@example.com
//   pnpm admin:revoke you@example.com
//
// Uses DATABASE_URL from the environment when it is set (to reach production), otherwise the one
// in apps/web/.env.local. It prints which database it changed. There is no way to do this from
// the app itself, on purpose.
import console from 'node:console';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';

import pg from 'pg';

const [action, rawEmail] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
if ((action !== 'grant' && action !== 'revoke') || !email) {
  console.error('Usage: pnpm admin:grant <email>   or   pnpm admin:revoke <email>');
  process.exit(1);
}

const envFile = resolve(import.meta.dirname, '../../../apps/web/.env.local');
// loadEnvFile never replaces a variable that is already set.
if (existsSync(envFile)) process.loadEnvFile(envFile);
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  const role = action === 'grant' ? 'admin' : 'user';
  const { rows } = await client.query('select banned_at from users where lower(email) = $1', [email]);
  if (action === 'grant' && rows[0]?.banned_at) {
    // The database refuses it too: a banned admin would be a way in for somebody we have shut out.
    console.error('That account is banned. Lift the ban first.');
    process.exit(1);
  }
  const { rowCount } = await client.query('update users set role = $1 where lower(email) = $2', [
    role,
    email,
  ]);
  const host = new URL(connectionString).hostname;
  if (rowCount === 0) {
    console.error(`No account with that email on ${host}. Sign in to the app once, then run this again.`);
    process.exitCode = 1;
  } else {
    console.warn(`Done on ${host}: the account is now "${role}".`);
  }
} finally {
  await client.end();
}
