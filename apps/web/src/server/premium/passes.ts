import 'server-only';

import { type AdminActor, endPasses, givePass, listPortfoliosByUser } from '@folix/db';
import type { PassId, PassSource } from '@folix/schema';

import { db } from '@/server/db';
import { expirePublicPages } from '@/server/portfolio/public-cache';

/** The public pages show what a pass opens, so they are made anew when one begins or is taken back. */
async function refreshPagesOf(userId: string): Promise<void> {
  for (const page of await listPortfoliosByUser(db, userId)) expirePublicPages(page.id, [page.slug]);
}

type StartPassInput = {
  userId: string;
  pass: PassId;
  source: PassSource;
  /** What it is for. The same one never counts twice, so a payment can be reported again safely. */
  reference: string;
  by?: AdminActor;
};

/** Gives an account a pass: for an admin now, and for a payment once there are prices. Null without the account. */
export async function startPass(input: StartPassInput) {
  const given = await givePass(db, input);
  if (given) await refreshPagesOf(input.userId);
  return given;
}

/** Takes back whatever an account has left. */
export async function stopPasses(userId: string, by: AdminActor): Promise<boolean> {
  const hasEnded = await endPasses(db, userId, by);
  // Also when nothing changed: an earlier try may have stopped right before this.
  await refreshPagesOf(userId);
  return hasEnded;
}
