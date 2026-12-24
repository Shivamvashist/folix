import 'server-only';

import { listPortfolioDraftsByUser } from '@folix/db';
import {
  countImportable,
  hasImportableContent,
  type ImportCounts,
  parsePortfolioContent,
  type PortfolioContent,
} from '@folix/schema';

import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { findMyPortfolio } from '@/server/portfolio/portfolio-data';

/** A portfolio whose details can start a new one, as offered on the "New portfolio" screen. */
export type ImportSource = {
  portfolioId: string;
  name: string;
  role: string;
  counts: ImportCounts;
};

/** Reads stored content of any version. Content that cannot be read is logged, never offered. */
function readContent(portfolioId: string, stored: unknown): PortfolioContent | null {
  const parsed = parsePortfolioContent(stored);
  if (parsed.ok) return parsed.content;
  console.error('[import] draft could not be read', { portfolioId });
  return null;
}

/** The signed-in user's portfolios that hold something to import, most recently edited first. */
export async function listMyImportSources(): Promise<ImportSource[]> {
  const user = await requireUser();
  const drafts = await listPortfolioDraftsByUser(db, user.id);
  return drafts.flatMap((draft) => {
    const content = readContent(draft.id, draft.draftContent);
    if (!content || !hasImportableContent(content)) return [];
    const { name, role } = content.basics;
    return [
      { portfolioId: draft.id, name: name.trim(), role: role.trim(), counts: countImportable(content) },
    ];
  });
}

/**
 * The latest draft of one of the signed-in user's portfolios, ready to review. Null when it
 * does not exist, belongs to someone else, or has nothing in it.
 */
export async function findMyImportSource(
  portfolioId: string,
): Promise<{ content: PortfolioContent; updatedAt: string } | null> {
  const portfolio = await findMyPortfolio(portfolioId);
  if (!portfolio) return null;
  const content = readContent(portfolio.id, portfolio.draftContent);
  if (!content || !hasImportableContent(content)) return null;
  return { content, updatedAt: portfolio.updatedAt.toISOString() };
}
