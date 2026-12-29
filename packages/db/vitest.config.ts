import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Each file starts a real Postgres and applies every migration. On a busy CI machine that takes
    // about 10 seconds, which is the usual limit, so releases failed at random.
    hookTimeout: 60_000,
  },
});
