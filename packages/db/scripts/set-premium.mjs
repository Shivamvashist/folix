// Gives an account a premium pass, or ends what it has. For trying things out, and for a present.
//
//   pnpm premium:give you@example.com month
//   pnpm premium:give you@example.com quarter
//   pnpm premium:end you@example.com
//
// Uses DATABASE_URL from the environment when it is set (to reach production), otherwise the one
// in apps/web/.env.local. It prints which database it changed. A public page that is open to
// visitors already is made anew within a day, or at once when its owner changes a setting. The
// admin API (PUT users/:id/pass) does the same and refreshes the pages too.
import console from 'node:console';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';

import pg from 'pg';

/** The same as PASS_MONTHS in packages/schema/src/premium.ts. */
const MONTHS = { month: 1, quarter: 3 };

const [action, rawEmail, pass = 'month'] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
const months = MONTHS[pass];
if ((action !== 'give' && action !== 'end') || !email || !months) {
  console.error('Usage: pnpm premium:give <email> <month|quarter>   or   pnpm premium:end <email>');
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

const LAST_END = `(select max(coalesce(ended_early_at, ends_at)) from premium_passes where user_id = $1)`;

const client = new pg.Client({ connectionString });
await client.connect();
try {
  const host = new URL(connectionString).hostname;
  const { rows } = await client.query('select id from users where lower(email) = $1', [email]);
  const userId = rows[0]?.id;
  if (!userId) {
    console.error(`No account with that email on ${host}. Sign in to the app once, then run this again.`);
    process.exitCode = 1;
  } else if (action === 'end') {
    const { rowCount } = await client.query(
      `update premium_passes set ended_early_at = now()
       where user_id = $1 and coalesce(ended_early_at, ends_at) > now()`,
      [userId],
    );
    console.warn(rowCount ? `Done on ${host}: the pass has ended.` : `Nothing to end on ${host}.`);
  } else {
    const { rows: made } = await client.query(
      `insert into premium_passes (user_id, pass, source, starts_at, ends_at)
       values ($1, $2, 'gift', greatest(now(), ${LAST_END}),
         greatest(now(), ${LAST_END}) + make_interval(months => $3::int))
       returning ends_at`,
      [userId, pass, months],
    );
    console.warn(`Done on ${host}: premium until ${made[0].ends_at.toISOString().slice(0, 10)}.`);
  }
} finally {
  await client.end();
}
