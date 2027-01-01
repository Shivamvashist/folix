import 'server-only';

import { schema } from '@folix/db';
import { cleanText, clip, TEXT_LIMITS, tidy } from '@folix/schema';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError } from 'better-auth/api';
import { nextCookies } from 'better-auth/next-js';
import { magicLink } from 'better-auth/plugins/magic-link';

import { env } from '@/env';
import { banChecks } from '@/server/auth/ban-check';
import { db } from '@/server/db';
import { sendMagicLinkEmail } from '@/server/email/send-magic-link-email';
import { authRateLimitStorage, checkRateLimit, EVERYONE } from '@/server/rate-limit/rate-limit';

const MAGIC_LINK_TTL_SECONDS = 10 * 60;
const HOUR = 60 * 60;
const DAY = 24 * HOUR;

/** The longest address the mail standard allows. */
const EMAIL_MAX_LENGTH = 254;

/** A name from Google, GitHub or a request, as we would have accepted it from our own form. */
const toName = (name: string) => clip(tidy(cleanText(name)), TEXT_LIMITS.name);

export const auth = betterAuth({
  baseURL: env.NEXT_PUBLIC_APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  // Passwords are not offered: sign-in is Google, GitHub or an email magic link.
  emailAndPassword: { enabled: false },
  socialProviders: {
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
      : {}),
    ...(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
      ? { github: { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET } }
      : {}),
  },
  account: {
    // The same verified email on Google and GitHub is one Folix account, not two. No provider is
    // named as trusted: that would link an address the provider never verified.
    accountLinking: { enabled: true },
    encryptOAuthTokens: true,
  },
  session: {
    // Signed out after 30 days away. Someone who comes back sooner stays signed in: the end moves
    // at most once a day (components/app/keep-signed-in.tsx). Every request reads the session from
    // the database, so signing out or deleting the account ends it at once everywhere.
    expiresIn: 30 * DAY,
    updateAge: DAY,
  },
  // Read with every session, so a banned account is refused even if a session of it were left over.
  user: { additionalFields: { bannedAt: { type: 'date', required: false, input: false } } },
  databaseHooks: {
    session: { create: banChecks },
    user: {
      create: {
        // Only what we use is kept. A picture from another site is never loaded, so it is not stored.
        before: async (user) =>
          user.email.length > EMAIL_MAX_LENGTH
            ? false
            : { data: { ...user, name: toName(user.name ?? ''), image: null } },
      },
    },
  },
  // On in production only. Counted in our database, so all servers share one count.
  rateLimit: {
    customStorage: authRateLimitStorage,
    customRules: {
      // By network, which can be a whole office. One email address has a tighter limit below.
      '/sign-in/magic-link': { window: HOUR, max: 20 },
      '/sign-in/social': { window: 60, max: 20 },
      // Reads one session and nothing more.
      '/get-session': false,
    },
  },
  plugins: [
    magicLink({
      expiresIn: MAGIC_LINK_TTL_SECONDS,
      storeToken: 'hashed',
      sendMagicLink: async ({ email, url }) => {
        if (env.NODE_ENV === 'production') {
          const own = await checkRateLimit('signInEmail', email.trim().toLowerCase());
          const all = own.isAllowed ? await checkRateLimit('signInEmailAll', EVERYONE) : own;
          if (!all.isAllowed)
            throw new APIError('TOO_MANY_REQUESTS', { message: 'Too many sign-in emails.' });
        }
        await sendMagicLinkEmail({ to: email, url });
      },
    }),
    // Must stay last: lets server actions set auth cookies.
    nextCookies(),
  ],
});

export type SocialProvider = 'google' | 'github';

/**
 * Whether sign-in links can be sent: always in development, where they print to the terminal, and
 * only with a Resend key in production, where sending would otherwise fail.
 */
export function isEmailSignInEnabled(): boolean {
  return Boolean(env.RESEND_API_KEY) || env.NODE_ENV !== 'production';
}

/** Sign-in methods that have keys configured. The login page renders only these. */
export function getEnabledSocialProviders(): SocialProvider[] {
  const providers: SocialProvider[] = [];
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) providers.push('google');
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) providers.push('github');
  return providers;
}
