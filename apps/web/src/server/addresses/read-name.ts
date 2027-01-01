import 'server-only';

import { isWithin, toHostname } from '@folix/schema';
import { parse } from 'tldts';

import { SITE } from '@/config/site';
import { toBareHost } from '@/lib/route-by-host';
import { PAGES_DOMAIN } from '@/server/addresses/hosts';

/** A name in two parts: what was bought, and what stands before it. `a.shivam.co.in` is `shivam.co.in` and `a`. */
export type DomainName = { hostname: string; bought: string; before: string };

/** Splits a name by the public list of endings. Null for an ending itself and for names nobody can buy. */
export function splitName(hostname: string): DomainName | null {
  const { domain, subdomain, isIcann, isPrivate } = parse(hostname, { allowPrivateDomains: true });
  if (!domain || !isIcann || isPrivate) return null;
  return { hostname, bought: domain, before: subdomain ?? '' };
}

type ReadName = { ok: true; name: DomainName } | { ok: false; problem: string };

/** The domain in what somebody typed, or what is wrong with it in words for them. */
export function readName(typed: string): ReadName {
  const hostname = toHostname(typed);
  if (!hostname) return { ok: false, problem: 'That does not look like a domain. Write it like shivam.com.' };
  const ours = [toBareHost(new URL(SITE.url).host), PAGES_DOMAIN].filter((name) => name !== null);
  if (ours.some((name) => isWithin(hostname, name))) {
    return { ok: false, problem: 'That one is ours. Write a domain that you own.' };
  }
  const name = splitName(hostname);
  if (!name)
    return { ok: false, problem: 'Nobody can own that one. Write the whole domain that you bought.' };
  return { ok: true, name };
}
