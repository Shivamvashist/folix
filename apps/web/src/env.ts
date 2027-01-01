import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

import { parseAdminKeys } from './lib/admin-keys';

/** The second is needed as soon as the first is set. A sender without a mail key does no harm. */
const NEEDS = [
  ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
  ['GOOGLE_CLIENT_SECRET', 'GOOGLE_CLIENT_ID'],
  ['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET'],
  ['GITHUB_CLIENT_SECRET', 'GITHUB_CLIENT_ID'],
  ['RESEND_API_KEY', 'EMAIL_FROM'],
  ['VERCEL_DOMAINS_TOKEN', 'VERCEL_PROJECT_ID'],
] as const;

/**
 * The only file that reads process.env. Everything else imports `env` from here,
 * so a missing or malformed variable fails at startup with a clear message.
 *
 * Adding a variable: add it here, to .env.example, to turbo.json (build env) and to
 * docs/engineering/environment.md.
 */
export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32, 'Generate one with: openssl rand -base64 32'),

    // Each sign-in method switches on only when its keys are present.
    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
    GITHUB_CLIENT_ID: z.string().min(1).optional(),
    GITHUB_CLIENT_SECRET: z.string().min(1).optional(),

    // Without a key, magic links are printed to the server console (development only).
    RESEND_API_KEY: z.string().min(1).optional(),
    EMAIL_FROM: z.string().min(1).optional(),

    // Public: shown on the legal pages and to owners of a page that was taken down. Until it is
    // set, the legal pages say they are a draft and stay out of search engines.
    CONTACT_EMAIL: z.email().optional(),

    // Reads uploaded CVs with Google Gemini, and nothing else. Without it, built-in rules read them.
    GEMINI_API_KEY: z.string().min(1).optional(),

    // Lets Vercel, and nobody else, start the daily clean-up. Without it the clean-up stays closed.
    CRON_SECRET: z.string().min(16, 'Generate one with: openssl rand -base64 32').optional(),

    // The domain whose subdomains are people's pages: `folix.in` gives `shivam.folix.in`. It needs a
    // wildcard at the host (docs/engineering/addresses.md). Without it nobody is offered one.
    PAGES_DOMAIN: z
      .string()
      .regex(/^(?:localhost|(?:[a-z0-9-]+\.)+[a-z]{2,})$/, 'Only the name, like folix.in')
      .optional(),

    // Adds people's own domains to the project on Vercel. Without it nobody can connect one.
    VERCEL_DOMAINS_TOKEN: z.string().min(1).optional(),
    // Vercel fills this one in by itself.
    VERCEL_PROJECT_ID: z.string().min(1).optional(),
    // Only when the project belongs to a team.
    VERCEL_TEAM_ID: z.string().min(1).optional(),

    // The public keys of the admin panel (docs/engineering/admin-api.md). Without them the admin API is
    // not there. The private keys never come near this app.
    ADMIN_API_KEYS: z
      .string()
      .refine((value) => parseAdminKeys(value) !== null, 'Write id:read:publicKey or id:full:publicKey')
      .optional(),
  },
  client: {
    // Addresses are built by adding a path, so a slash at the end would be doubled.
    NEXT_PUBLIC_APP_URL: z.url().transform((url) => url.replace(/\/+$/, '')),
    // The one switch for everything about premium. Only `on` switches it on, so forgetting it sells nothing.
    NEXT_PUBLIC_PREMIUM: z.enum(['on', 'off']).default('off'),
  },
  createFinalSchema: (shape, isServer) =>
    z.object(shape).superRefine((values, context) => {
      if (!isServer) return;
      // Half a setup fails quietly later: a missing button, or email that reaches nobody.
      for (const [setting, needed] of NEEDS) {
        if (!values[setting] || values[needed]) continue;
        context.addIssue({ code: 'custom', path: [needed], message: `Needed together with ${setting}` });
      }
    }),
  experimental__runtimeEnv: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_PREMIUM: process.env.NEXT_PUBLIC_PREMIUM,
  },
  emptyStringAsUndefined: true,
  skipValidation: process.env.SKIP_ENV_VALIDATION === 'true',
});
