import type { Metadata, Route } from 'next';
import { notFound, redirect } from 'next/navigation';

import { PublicPortfolio } from '@/components/public/public-portfolio';
import { SITE } from '@/config/site';
import { toBareHost } from '@/lib/route-by-host';
import { readSubdomain, toFreeUrl } from '@/server/addresses/hosts';
import { findPublicPage, findSlugAtHost } from '@/server/portfolio/portfolio-data';
import { getOwnAddressMetadata, NOT_FOUND_METADATA } from '@/server/portfolio/public-metadata';

/**
 * A page at an address of its own. Visitors see `shivam.com/` in their browser: `proxy.ts` turns the name into
 * this path, and lets nobody ask for the path itself.
 */
type HostPageProps = PageProps<'/site/[host]'>;

// The same two as the page at the free address, for the same reasons.
export const instant = false;
export const ensureStatic = 'navigation';

/** The page a name stands for, and whether it may be shown there now. */
async function findPageAtHost(rawHost: string) {
  const host = toBareHost(decodeURIComponent(rawHost));
  const slug = await findSlugAtHost(host);
  const page = slug ? await findPublicPage(slug) : null;
  if (!slug || !page) return null;
  // The address was changed a short while ago. Both the old and the new one are free addresses too.
  if (page.kind === 'redirect') return { kind: 'moved' as const, to: toFreeUrl(page.slug) };
  if (page.ownHosts.includes(host)) return { kind: 'here' as const, slug, page };
  // A subdomain nobody asked for is no address. One that was paid for leads to where the page is now.
  const wasTheirs = readSubdomain(host) === null || page.usesSubdomain;
  return wasTheirs ? { kind: 'moved' as const, to: toFreeUrl(slug) } : null;
}

export async function generateMetadata({ params }: HostPageProps): Promise<Metadata> {
  const found = await findPageAtHost((await params).host);
  return found?.kind === 'here' ? getOwnAddressMetadata(found.slug, found.page) : NOT_FOUND_METADATA;
}

/** One sample for the build, as at the free address. It belongs to nobody. */
export function generateStaticParams(): { host: string }[] {
  return [{ host: 'folix-sample.invalid' }];
}

export default async function HostPage({ params }: HostPageProps) {
  const found = await findPageAtHost((await params).host);
  if (!found) notFound();
  // Temporary: with a new pass the page is back here.
  if (found.kind === 'moved') redirect(found.to as Route);
  return <PublicPortfolio slug={found.slug} page={found.page} site={SITE.url} />;
}
