import 'server-only';

import { getAddressEnd, isReservedSlug } from '@folix/schema';

import { getPublicPortfolioRoute } from '@/config/routes';
import { SITE } from '@/config/site';
import { env } from '@/env';

/** The domain whose subdomains are pages, such as `folix.in` for `shivam.folix.in`. Null until it is set. */
export const PAGES_DOMAIN = env.PAGES_DOMAIN ?? null;

/** Whether people can connect a domain of their own: it takes a key for the service that hosts us. */
export const CAN_CONNECT_DOMAINS = Boolean(env.VERCEL_DOMAINS_TOKEN && env.VERCEL_PROJECT_ID);

export function getSubdomain(slug: string): string | null {
  return PAGES_DOMAIN && !isReservedSlug(slug) ? `${slug}.${PAGES_DOMAIN}` : null;
}

/** The slug in a subdomain of ours, or null when the name is somebody's own domain. */
export function readSubdomain(host: string): string | null {
  return PAGES_DOMAIN && host.endsWith(`.${PAGES_DOMAIN}`) ? host.slice(0, -PAGES_DOMAIN.length - 1) : null;
}

/** The free address, which every page keeps. */
export const toFreeUrl = (slug: string): string => `${SITE.url}${getPublicPortfolioRoute(slug)}`;

type AddressChoice = {
  slug: string;
  usesSubdomain: boolean;
  ownHostname: string | null;
  premiumEnd: Date | null;
};

/**
 * The addresses of its own that a page can be seen at now, the one its owner prefers first: their domain, then
 * the subdomain. None once the days after the end of a pass are over.
 */
export function getOwnHosts({ slug, usesSubdomain, ownHostname, premiumEnd }: AddressChoice): string[] {
  const end = getAddressEnd(premiumEnd);
  if (!end || end <= new Date()) return [];
  const subdomain = usesSubdomain ? getSubdomain(slug) : null;
  return [ownHostname, subdomain].filter((host) => host !== null);
}
