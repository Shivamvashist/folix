import 'server-only';

import { countReportedPages, listOpenReports, listTakenDownPages, type TakenDownPage } from '@folix/db';

import { groupReports, type ReportedPage } from '@/lib/group-reports';
import { REASONS_BY_HARM } from '@/lib/report-reasons';
import { findAdmin, requireAdmin } from '@/server/auth/admin';
import { db } from '@/server/db';

export type ModerationQueue = {
  reported: ReportedPage[];
  takenDown: (Omit<TakenDownPage, 'takenDownAt'> & { takenDownAt: string | null })[];
};

/** Everything on the moderation screen. Admins only. */
export async function getModerationQueue(): Promise<ModerationQueue> {
  await requireAdmin();
  const [reports, takenDown] = await Promise.all([
    listOpenReports(db, REASONS_BY_HARM),
    listTakenDownPages(db),
  ]);
  return {
    reported: groupReports(reports),
    takenDown: takenDown.map((page) => ({ ...page, takenDownAt: page.takenDownAt?.toISOString() ?? null })),
  };
}

/** How many pages wait for a look, or null when the signed-in user is not an admin. */
export async function getMyModerationCount(): Promise<number | null> {
  return (await findAdmin()) ? countReportedPages(db) : null;
}
