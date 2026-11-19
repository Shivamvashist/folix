// Copies the variables the Neon CLI manages from the root .env.local (where `neon deploy`
// and `neon env pull` write them) into apps/web/.env.local (where Next.js reads them).
// Every other line in the app's env file is left exactly as it is. Run with `pnpm env:sync`.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SOURCE = resolve(process.cwd(), '.env.local');
const TARGET = resolve(process.cwd(), 'apps/web/.env.local');
const KEYS = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'];

if (!existsSync(SOURCE)) {
  console.error('No root .env.local found. Run `neon env pull` first.');
  process.exit(1);
}
if (!existsSync(TARGET)) {
  console.error('No apps/web/.env.local found. Copy apps/web/.env.example to it first.');
  process.exit(1);
}

/** Reads `KEY=value` lines into a map. Values are kept verbatim, quotes included. */
function parseEnv(text) {
  const values = new Map();
  for (const line of text.split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (match) values.set(match[1], match[2]);
  }
  return values;
}

const source = parseEnv(readFileSync(SOURCE, 'utf8'));
let lines = readFileSync(TARGET, 'utf8').split(/\r?\n/);
const synced = [];

for (const key of KEYS) {
  const value = source.get(key);
  if (value === undefined) continue;
  const index = lines.findIndex((line) => line.startsWith(`${key}=`));
  if (index === -1) lines.push(`${key}=${value}`);
  else lines[index] = `${key}=${value}`;
  synced.push(key);
}

lines = lines.join('\n').replace(/\n*$/, '\n');
writeFileSync(TARGET, lines);
console.log(synced.length > 0 ? `Synced: ${synced.join(', ')}` : 'Nothing to sync.');
