import 'server-only';

import {
  findPageByHostname,
  findPortfolioForUser,
  findPublishedBySlug,
  countSlugChanges,
  findSlugRedirect,
  getSlugHolder,
  isPublishingBlocked,
  listPortfoliosByUser,
  listPublishedSlugs,
  type PortfolioRow,
  type PortfolioSummary,
  type PublishedSnapshot,
} from '@folix/db';
import { getAddressEnd, getSlugIssue, SLUG_CHANGE_WINDOW_DAYS, SLUG_CHANGES_PER_WINDOW } from '@folix/schema';
import { cacheLife, cacheTag } from 'next/cache';
import { cache } from 'react';
import { z } from 'zod';

import { suggestOtherSlugs, suggestSlug } from '@/lib/slug-messages';
import { getOwnHosts, readSubdomain } from '@/server/addresses/hosts';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { parseStoredPortfolio } from '@/server/portfolio/parse-stored';
import { listOffTemplateIds, TEMPLATES_TAG, toWorn } from '@/server/templates/template-availability';

/** The cache tag for a public portfolio page. Publishing and unpublishing update it. */
export function getPortfolioTag(slug: string): string {
  return `portfolio:${slug}`;
}

/** The cache tag for everything cached about one portfolio, such as redirects from its old addresses. */
export function getPortfolioIdTag(portfolioId: string): string {
  return `portfolio-id:${portfolioId}`;
}

/** The signed-in user's portfolios, newest first. Read once per request, however many parts ask. */
export const listMyPortfolios = cache(async (): Promise<PortfolioSummary[]> => {
  const user = await requireUser();
  return listPortfoliosByUser(db, user.id);
});

/** One of the signed-in user's portfolios, or null. Someone else's portfolio is also null. */
export async function findMyPortfolio(portfolioId: string): Promise<PortfolioRow | null> {
  const user = await requireUser();
  if (!z.uuid().safeParse(portfolioId).success) return null;
  return findPortfolioForUser(db, user.id, portfolioId);
}

/** How many more times the signed-in user can change an address in the current window. */
export async function getMySlugChangesLeft(): Promise<number> {
  const user = await requireUser();
  const changes = await countSlugChanges(db, user.id, SLUG_CHANGE_WINDOW_DAYS);
  return Math.max(0, SLUG_CHANGES_PER_WINDOW - changes);
}

/** Whether a taken down page keeps the signed-in user from publishing anything. */
export async function isMyPublishingBlocked(): Promise<boolean> {
  const user = await requireUser();
  return isPublishingBlocked(db, user.id);
}

/**
 * The address to offer for a portfolio that never had one: made from the name on it, and one that is
 * free. The plain one when none of the ideas are, so the owner starts from something they know.
 */
export async function suggestFreeSlug(name: string, portfolioId: string): Promise<string> {
  await requireUser();
  const wanted = suggestSlug(name);
  const ideas = [wanted, ...suggestOtherSlugs(wanted)].filter((slug) => getSlugIssue(slug) === null);
  const holders = await Promise.all(ideas.map((slug) => getSlugHolder(db, slug, portfolioId)));
  return ideas.find((_, index) => holders[index] === 'free') ?? wanted;
}

type PublicPortfolio = {
  /** Needed for the report link. */
  portfolioId: string;
  snapshot: PublishedSnapshot;
  isSearchHidden: boolean;
  acceptsMessages: boolean;
  /** "Made with Folix" is left out. */
  hidesBadge: boolean;
  /** Its owner asked for the subdomain, whether or not it works now. */
  usesSubdomain: boolean;
  /** Where else it can be seen now, the preferred one first (server/addresses/hosts.ts). */
  ownHosts: string[];
};

/** What lives at a public address: a portfolio, a redirect from an old address, or nothing. */
export type PublicPage =
  ({ kind: 'portfolio' } & PublicPortfolio) | { kind: 'redirect'; slug: string } | null;

/** The shortest time a page is kept. Next.js does not store one that is kept for less. */
const MIN_KEPT_SECONDS = 10 * 60;
const DAY_SECONDS = 24 * 60 * 60;

/** How long to keep a page that shows what a pass opens: a day as ever, but not past the end of the pass. */
function lastUntil(end: Date | null) {
  const left = Math.floor(((end?.getTime() ?? 0) - Date.now()) / 1000);
  const expire = Math.max(MIN_KEPT_SECONDS, Math.min(left, 7 * DAY_SECONDS));
  return { stale: 5 * 60, revalidate: Math.min(DAY_SECONDS, Math.floor(expire / 2)), expire };
}

/**
 * What to show at a public address, cached until the owner publishes, unpublishes, deletes or
 * changes the address again. A snapshot that no longer matches the content schema is treated as
 * missing and logged, never rendered broken.
 */
export async function findPublicPage(slug: string): Promise<PublicPage> {
  'use cache';
  cacheTag(getPortfolioTag(slug));

  const row = await findPublishedBySlug(db, slug);
  if (row) {
    cacheTag(getPortfolioIdTag(row.id), TEMPLATES_TAG);
    const isPremium = row.premiumEnd !== null && row.premiumEnd > new Date();
    const hidesBadge = row.hidesBadge && isPremium;
    const ownHosts = getOwnHosts({ slug, ...row });
    if (hidesBadge) cacheLife(lastUntil(row.premiumEnd));
    else if (ownHosts.length > 0) cacheLife(lastUntil(getAddressEnd(row.premiumEnd)));
    else cacheLife('days');
    const snapshot = parseStoredPortfolio(row.snapshot);
    if (!snapshot) {
      console.error('[portfolio] published snapshot could not be read', { portfolioId: row.id });
      return null;
    }
    return {
      kind: 'portfolio',
      portfolioId: row.id,
      snapshot: toWorn(snapshot, await listOffTemplateIds()),
      isSearchHidden: row.isSearchHidden,
      acceptsMessages: row.acceptsMessages,
      hidesBadge,
      usesSubdomain: row.usesSubdomain,
      ownHosts,
    };
  }

  // An address given up in the last 30 days points to where the portfolio lives now. Holds end
  // on their own, so this answer is kept for hours, not days.
  cacheLife('hours');
  const redirect = await findSlugRedirect(db, slug);
  if (!redirect) return null;
  cacheTag(getPortfolioIdTag(redirect.portfolioId));
  return { kind: 'redirect', slug: redirect.slug };
}

/** The cache tag for which page is shown at a name. */
export function getHostTag(host: string): string {
  return `host:${host}`;
}

/** The slug of the page a name stands for: in the name itself, or found by somebody's own domain. */
export async function findSlugAtHost(host: string): Promise<string | null> {
  'use cache';
  cacheLife('hours');
  cacheTag(getHostTag(host));
  const slug = readSubdomain(host);
  if (slug) return slug;
  const page = await findPageByHostname(db, host);
  if (page) cacheTag(getPortfolioIdTag(page.portfolioId));
  return page?.slug ?? null;
}

/** Every page search engines may list. Kept for an hour, so crawlers do not reach the database. */
export async function listSearchablePages(): Promise<{ slug: string; publishedAt: Date | null }[]> {
  'use cache';
  cacheLife('hours');
  return listPublishedSlugs(db);
}
