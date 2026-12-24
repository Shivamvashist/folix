// The build command on Vercel (apps/web/vercel.json). For production it first applies database
// migrations, so new code never meets an old database. If a migration fails the build stops and
// the version that is live stays live. Preview builds never touch the database.
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function run(command) {
  console.warn(`> ${command}`);
  const { status } = spawnSync(command, { cwd: ROOT, stdio: 'inherit', shell: true });
  if (status !== 0) process.exit(status ?? 1);
}

if (process.env.VERCEL_ENV === 'production') {
  if (!process.env.DATABASE_URL_UNPOOLED && !process.env.DATABASE_URL) {
    console.error('Set DATABASE_URL (and DATABASE_URL_UNPOOLED) for Production in the Vercel project.');
    process.exit(1);
  }
  run('pnpm db:migrate');
} else {
  console.warn('Not a production build: migrations are left alone.');
}
run('pnpm turbo run build --filter=@folix/web');
