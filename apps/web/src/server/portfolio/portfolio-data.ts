import 'server-only';

import {
  findPortfolioForUser,
  findPublishedBySlug,
  listPortfoliosByUser,
  type PortfolioRow,
  type PortfolioSummary,
  type PublishedSnapshot,
} from '@folix/db';
import { cacheLife, cacheTag } from 'next/cache';
import { z } from 'zod';

import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { parseStoredPortfolio } from '@/server/portfolio/parse-stored';

/** The cache tag for a public portfolio page. Publishing and unpublishing update it. */
export function getPortfolioTag(slug: string): string {
  return `portfolio:${slug}`;
}

/** The signed-in user's portfolios, for the dashboard. */
export async function listMyPortfolios(): Promise<PortfolioSummary[]> {
  const user = await requireUser();
  return listPortfoliosByUser(db, user.id);
}

/** One of the signed-in user's portfolios, or null. Someone else's portfolio is also null. */
export async function findMyPortfolio(portfolioId: string): Promise<PortfolioRow | null> {
  const user = await requireUser();
  if (!z.uuid().safeParse(portfolioId).success) return null;
  return findPortfolioForUser(db, user.id, portfolioId);
}

export type PublicPortfolio = {
  snapshot: PublishedSnapshot;
  isSearchHidden: boolean;
};

/**
 * The published snapshot for a slug, cached until the owner publishes again. A snapshot that
 * no longer matches the content schema is treated as missing and logged, never rendered broken.
 */
export async function findPublicPortfolio(slug: string): Promise<PublicPortfolio | null> {
  'use cache';
  cacheTag(getPortfolioTag(slug));
  cacheLife('days');

  const row = await findPublishedBySlug(db, slug);
  if (!row) return null;

  const snapshot = parseStoredPortfolio(row.snapshot);
  if (!snapshot) {
    console.error('[portfolio] published snapshot could not be read', { portfolioId: row.id });
    return null;
  }
  return { snapshot, isSearchHidden: row.isSearchHidden };
}
