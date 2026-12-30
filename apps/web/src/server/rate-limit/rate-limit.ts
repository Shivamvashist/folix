import 'server-only';

import { createHmac } from 'node:crypto';

import { consumeRateLimit, type RateLimitResult } from '@folix/db';
import { headers } from 'next/headers';

import { env } from '@/env';
import { db } from '@/server/db';
import { getClientAddress, hashVisitor } from '@/server/engagement/visitor';

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * How often one account, visitor or email address may do something. Generous for a person, tight
 * for a script. Everyone behind one office or college network counts as one visitor, so limits by
 * visitor leave room for many. Messages have their own limits, counted from the stored messages.
 */
const RATE_LIMITS = {
  /** Per account. Reading a file is the most work a request can ask for. */
  cvUpload: { max: 20, windowSeconds: HOUR },
  /** Per account. Each one costs money. Past it, the built-in rules read the file. */
  cvModel: { max: 15, windowSeconds: DAY },
  /** Per account. One check each time typing an address pauses. */
  addressCheck: { max: 60, windowSeconds: MINUTE },
  /** Per account. Reads everything the account has. */
  accountExport: { max: 10, windowSeconds: HOUR },
  /** Per visitor. */
  report: { max: 10, windowSeconds: HOUR },
  /** Per visitor, over all pages. */
  view: { max: 120, windowSeconds: HOUR },
  /** Per visitor, over all of Folix. */
  visit: { max: 60, windowSeconds: HOUR },
  /** Per account, for noting that it was used today. */
  activeDay: { max: 30, windowSeconds: HOUR },
  /** Per key of the admin panel. */
  adminRead: { max: 240, windowSeconds: MINUTE },
  adminWrite: { max: 30, windowSeconds: MINUTE },
  /** Per email address, so nobody's inbox can be flooded from many networks. */
  signInEmail: { max: 5, windowSeconds: HOUR },
} as const;

type RateLimitName = keyof typeof RATE_LIMITS;

/** Keyed, so the table of counts never says which account, visitor or address a row is about. */
function toKey(name: string, subject: string): string {
  const hash = createHmac('sha256', `${env.BETTER_AUTH_SECRET}:folix-rate-limit`).update(subject);
  return `${name}:${hash.digest('base64url')}`;
}

/** Counts one use and says whether it is still allowed. `subject` is who is being counted. */
export function checkRateLimit(name: RateLimitName, subject: string): Promise<RateLimitResult> {
  return consumeRateLimit(db, { key: toKey(name, subject), ...RATE_LIMITS[name] });
}

/** Tells a client when to come back. Goes with every 429 answer. */
export function getRetryHeaders({ retryAfterSeconds }: RateLimitResult) {
  return { 'Cache-Control': 'no-store', 'Retry-After': String(retryAfterSeconds) };
}

/** The same for someone who is not signed in, by a hash of their network address. */
export async function checkVisitorRateLimit(name: RateLimitName): Promise<RateLimitResult> {
  return checkRateLimit(name, hashVisitor(getClientAddress(await headers())));
}

/**
 * Where the auth library counts sign-in attempts: the same table, so all servers share one count.
 * Its keys hold a network address, so they are hashed like the others.
 */
export const authRateLimitStorage = {
  async consume(key: string, rule: { window: number; max: number }) {
    const { isAllowed, retryAfterSeconds } = await consumeRateLimit(db, {
      key: toKey('auth', key),
      max: rule.max,
      windowSeconds: rule.window,
    });
    return { allowed: isAllowed, retryAfter: isAllowed ? null : retryAfterSeconds };
  },
};
