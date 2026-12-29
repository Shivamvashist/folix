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
 * The part of an address that stays with one visitor. A home connection owns a whole block of
 * IPv6 addresses and can switch between them freely, so only the block counts.
 */
export function getNetworkPart(address: string): string {
  if (!address.includes(':')) return address;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)?.[1];
  if (mapped) return mapped;
  const [head = '', tail = ''] = address.toLowerCase().split('::');
  const start = head.split(':').filter(Boolean);
  const end = tail.split(':').filter(Boolean);
  const gap = Array.from({ length: Math.max(0, 8 - start.length - end.length) }, () => '0');
  return [...start, ...gap, ...end]
    .slice(0, 4)
    .map((part) => part.replace(/^0+(?=.)/, ''))
    .join(':');
}

/**
 * A keyed hash of the visitor's address, so limits can count one visitor without storing where
 * they are. The key is derived from the auth secret, so it never leaves the server, and the
 * hash cannot be reversed or matched against a list of addresses.
 */
export function hashVisitor(address: string): string {
  return createHmac('sha256', `${env.BETTER_AUTH_SECRET}:folix-visitor`)
    .update(getNetworkPart(address) || 'unknown')
    .digest('base64url');
}

export function isAutomatedClient(headerList: Headers): boolean {
  const agent = headerList.get('user-agent') ?? '';
  return agent === '' || BOT_PATTERN.test(agent);
}
