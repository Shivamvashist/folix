import 'server-only';

import { clip, toPublicContent } from '@folix/schema';
import type { Metadata } from 'next';

import { SITE } from '@/config/site';
import { getInitialIcon } from '@/lib/initial-icon';
import { toHostUrl } from '@/lib/page-address';
import { toFreeUrl } from '@/server/addresses/hosts';
import type { PublicPage } from '@/server/portfolio/portfolio-data';

export type ShownPage = Extract<PublicPage, { kind: 'portfolio' }>;

export const NOT_FOUND_METADATA: Metadata = { title: 'Not found', robots: { index: false } };

/** The one address search engines should keep: the owner's own, while it works, or else the free one. */
export function getMainUrl(slug: string, page: ShownPage): string {
  const [host] = page.ownHosts;
  return host ? toHostUrl(host) : toFreeUrl(slug);
}

/** What search engines and shared links show of a public page. */
export function getPublicMetadata(slug: string, page: ShownPage): Metadata {
  const { basics } = toPublicContent(page.snapshot.content);
  const title = basics.role ? `${basics.name}, ${basics.role}` : basics.name;
  const description = basics.headline.text || clip(basics.bio.text, 160);
  const url = getMainUrl(slug, page);
  return {
    // The owner's name is the brand on their own page.
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: page.isSearchHidden ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { type: 'profile', title, description, url },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/** The same at an address of its own, where nothing says Folix unless the page itself does. */
export function getOwnAddressMetadata(slug: string, page: ShownPage): Metadata {
  const metadata = getPublicMetadata(slug, page);
  const { name } = toPublicContent(page.snapshot.content).basics;
  const picture = { url: `${toFreeUrl(slug)}/opengraph-image`, width: 1200, height: 630, alt: name };
  return {
    ...metadata,
    applicationName: null,
    authors: { name },
    creator: null,
    keywords: null,
    category: null,
    icons: {
      icon: {
        url: getInitialIcon(name, page.snapshot.theme.accent),
        type: 'image/svg+xml',
        sizes: 'any',
      },
    },
    openGraph: { ...metadata.openGraph, images: [picture] },
    twitter: { ...metadata.twitter, images: [picture] },
    other: page.hidesBadge ? undefined : { generator: SITE.name },
  };
}
