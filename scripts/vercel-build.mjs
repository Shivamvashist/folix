// The build command on Vercel (apps/web/vercel.json). It checks the settings first, so a missing one
// is named before anything is touched. For production it then applies database migrations, so new
// code never meets an old database. If a step fails the build stops and the version that is live
// stays live. Preview builds never touch the database.
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { env } = process;
const isProduction = env.VERCEL_ENV === 'production';
const target = isProduction ? 'Production' : 'Preview';

function run(command) {
  console.warn(`> ${command}`);
  const { status } = spawnSync(command, { cwd: ROOT, stdio: 'inherit', shell: true });
  if (status !== 0) process.exit(status ?? 1);
}

/** Vercel knows its own address, so the first deployment does not have to guess it. */
function fillInAddress() {
  if (env.NEXT_PUBLIC_APP_URL) return;
  const host = isProduction ? env.VERCEL_PROJECT_PRODUCTION_URL : (env.VERCEL_BRANCH_URL ?? env.VERCEL_URL);
  if (!host) return;
  env.NEXT_PUBLIC_APP_URL = `https://${host}`;
  console.warn(`NEXT_PUBLIC_APP_URL is not set. Using ${env.NEXT_PUBLIC_APP_URL}`);
}

/** Only what the site cannot start without. apps/web/src/env.ts checks every value in full. */
function findProblems() {
  const problems = [];
  if (!env.NEXT_PUBLIC_APP_URL) {
    problems.push('NEXT_PUBLIC_APP_URL is missing. It is the live address, like https://example.com');
  } else if (isProduction && !env.NEXT_PUBLIC_APP_URL.startsWith('https://')) {
    problems.push('NEXT_PUBLIC_APP_URL must be the live address and start with https://');
  }
  if (!env.DATABASE_URL) {
    problems.push('DATABASE_URL is missing. Neon > your live project > Connect, with pooling on');
  }
  if (!env.BETTER_AUTH_SECRET) {
    problems.push('BETTER_AUTH_SECRET is missing. A new random text: .env.example says how to make one');
  } else if (env.BETTER_AUTH_SECRET.length < 32) {
    problems.push('BETTER_AUTH_SECRET is too short. It needs 32 characters or more');
  }
  return problems;
}

fillInAddress();
const problems = findProblems();
if (problems.length > 0) {
  console.error(`\nThe build stopped before changing anything. Fix this in Vercel:\n`);
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(
    `\nProject > Settings > Environment Variables, with "${target}" ticked. Then deploy again.\n` +
      'Every setting is explained in .env.example.\n',
  );
  process.exit(1);
}
if (!env.GITHUB_CLIENT_ID && !env.GOOGLE_CLIENT_ID && !env.RESEND_API_KEY) {
  console.warn('Nobody can sign in yet: add the GitHub, Google or Resend keys (see .env.example).');
}

if (isProduction) run('pnpm db:migrate');
else console.warn('Not a production build: migrations are left alone.');
run('pnpm turbo run build --filter=@folix/web');
