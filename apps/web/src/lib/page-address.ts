import { getPublicPortfolioRoute } from '@/config/routes';
import { SITE } from '@/config/site';

/** Where visitors find a page: how it is written, and what the link is. */
export type PageAddress = { label: string; href: string };

/** The link to a name: https, or whatever this computer serves while building. */
export function toHostUrl(host: string): string {
  const { protocol, port } = new URL(SITE.url);
  return `${protocol}//${host}${port ? `:${port}` : ''}`;
}

/** Its own address while it has one that works, or else the free one. */
export function getPageAddress(slug: string, ownHost: string | null): PageAddress {
  return ownHost
    ? { label: ownHost, href: toHostUrl(ownHost) }
    : { label: `folix/${slug}`, href: getPublicPortfolioRoute(slug) };
}
