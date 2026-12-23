import 'server-only';

import { createHmac } from 'node:crypto';

import { env } from '@/env';

/** Words that mark an automated client. A page view from one is not counted. */
const BOT_PATTERN = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor/i;

/** The visitor's network address, as the hosting proxy reports it. Empty when unknown. */
export function getClientAddress(headerList: Headers): string {
  const forwarded = headerList.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || headerList.get('x-real-ip')?.trim() || '';
}

/**
 * A keyed hash of the visitor's address, so limits can count one visitor without storing where
 * they are. The key is derived from the auth secret, so it never leaves the server, and the
 * hash cannot be reversed or matched against a list of addresses.
 */
export function hashVisitor(address: string): string {
  return createHmac('sha256', `${env.BETTER_AUTH_SECRET}:folix-visitor`)
    .update(address || 'unknown')
    .digest('base64url');
}

export function isAutomatedClient(headerList: Headers): boolean {
  const agent = headerList.get('user-agent') ?? '';
  return agent === '' || BOT_PATTERN.test(agent);
}
