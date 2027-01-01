import 'server-only';

import {
  type AdminActor,
  countTemplateUse,
  dismissReports,
  endTakedown,
  findPageOfUser,
  listOpenReports,
  listTemplateSettings,
  setAiPrice,
  setBan,
  setTemplateLive,
  takeDownPortfolio,
} from '@folix/db';
import { DEFAULT_TEMPLATE_ID, HELD_TEMPLATE_IDS, type ReportReason, templateIdSchema } from '@folix/schema';
import { TEMPLATE_LIST } from '@folix/templates';
import { z } from 'zod';

import { REASONS_BY_HARM } from '@/lib/report-reasons';
import { AdminError } from '@/server/admin/admin-error';
import { db } from '@/server/db';
import { expirePublicPages } from '@/server/portfolio/public-cache';
import { expireTemplates } from '@/server/templates/template-availability';

/** What the admin panel can change. Each one says what should be, so sending it again does no harm. */

export async function setUserStatus(userId: string, reason: ReportReason | null, by: AdminActor) {
  const result = await setBan(db, userId, reason, by);
  if (!result.ok) {
    throw result.reason === 'notFound'
      ? new AdminError('notFound', 'There is no account with that id.')
      : new AdminError('conflict', 'An admin cannot be banned. Take the role away first.');
  }
  // Also when nothing changed: an earlier try may have stopped right before this.
  for (const page of result.pages) expirePublicPages(page.portfolioId, [page.slug]);
  return { changed: result.hasChanged };
}

type PageStatus =
  { status: 'takenDown'; reason: ReportReason } | { status: 'restored' } | { status: 'released' };

export async function setPageStatus(
  { userId, pageId }: { userId: string; pageId: string },
  change: PageStatus,
  by: AdminActor,
) {
  const missing = new AdminError('notFound', 'This account has no page with that id.');
  if (!z.uuid().safeParse(pageId).success) throw missing;
  const target = { portfolioId: pageId, ownerId: userId, by };

  if (change.status === 'takenDown') {
    const result = await takeDownPortfolio(db, { ...target, reason: change.reason });
    if (!result) throw missing;
    expirePublicPages(pageId, [result.slug]);
    return { changed: result.hasChanged };
  }
  const isRestored = change.status === 'restored';
  const result = await endTakedown(db, { ...target, outcome: isRestored ? 'live' : 'unpublished' });
  if (result) {
    expirePublicPages(pageId, [result.slug]);
    return { changed: true };
  }
  const page = await findPageOfUser(db, userId, pageId);
  if (!page) throw missing;
  // The same change sent twice, because the first answer was lost: it is as asked already.
  if (page.status === 'takenDown' || isRestored !== (page.status === 'published')) {
    throw new AdminError('conflict', 'That page is not taken down any more.');
  }
  expirePublicPages(pageId, [page.slug]);
  return { changed: false };
}

export async function listTemplatesAnswer() {
  const [settings, use] = await Promise.all([listTemplateSettings(db), countTemplateUse(db)]);
  return {
    templates: TEMPLATE_LIST.map(({ id, name }) => {
      const setting = settings.find((row) => row.templateId === id);
      const counts = use.find((row) => row.id === id);
      return {
        id,
        name,
        isLive: setting?.isLive ?? true,
        isFallback: id === DEFAULT_TEMPLATE_ID,
        pages: counts?.pages ?? 0,
        livePages: counts?.livePages ?? 0,
        updatedAt: setting?.updatedAt.toISOString() ?? null,
      };
    }),
  };
}

export async function setTemplateStatus(templateId: string, isLive: boolean, by: AdminActor) {
  const id = templateIdSchema.safeParse(templateId);
  if (!id.success || HELD_TEMPLATE_IDS.includes(id.data)) {
    throw new AdminError('notFound', 'There is no template with that id.');
  }
  if (id.data === DEFAULT_TEMPLATE_ID && !isLive) {
    throw new AdminError('conflict', 'Every page falls back to this template, so it stays on.');
  }
  const changed = await setTemplateLive(db, id.data, isLive, by);
  expireTemplates();
  return { changed };
}

export async function listReportsAnswer() {
  const reports = await listOpenReports(db, REASONS_BY_HARM);
  return {
    reports: reports.map(({ portfolioId, page, createdAt, ...report }) => ({
      ...report,
      pageId: portfolioId,
      pageStatus: page.status,
      createdAt: createdAt.toISOString(),
    })),
  };
}

export async function dismissReportsFor(reportIds: string[], by: AdminActor) {
  return { changed: (await dismissReports(db, reportIds, by)) > 0 };
}

type Price = { model: string; validFrom: string; inputMicros: number; outputMicros: number };

export async function setModelPrice({ validFrom, ...price }: Price, by: AdminActor) {
  return { changed: await setAiPrice(db, { ...price, validFrom: new Date(validFrom) }, by) };
}
