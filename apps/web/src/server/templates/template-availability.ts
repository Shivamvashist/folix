import 'server-only';

import { listOffTemplates, type PublishedSnapshot } from '@folix/db';
import {
  DEFAULT_TEMPLATE_ID,
  HELD_TEMPLATE_IDS,
  isPremiumTemplate,
  TEMPLATE_IDS,
  type TemplateId,
  templateIdSchema,
} from '@folix/schema';
import { cacheLife, cacheTag, revalidateTag } from 'next/cache';

import { isComingSoon } from '@/config/premium';
import { db } from '@/server/db';

/** On everything that depends on which templates are on, the public pages included. */
export const TEMPLATES_TAG = 'templates';

/**
 * The templates nobody can have now: held back in code, or switched off by an admin. Kept until one is
 * switched. Ask only while answering a
 * request: a build has no database to read.
 */
export async function listOffTemplateIds(): Promise<TemplateId[]> {
  'use cache';
  cacheTag(TEMPLATES_TAG);
  cacheLife('days');
  const ids = await listOffTemplates(db);
  const switchedOff = ids.flatMap((id) => {
    const parsed = templateIdSchema.safeParse(id);
    return parsed.success && parsed.data !== DEFAULT_TEMPLATE_ID ? [parsed.data] : [];
  });
  return [...new Set([...HELD_TEMPLATE_IDS, ...switchedOff])];
}

/** What a new page cannot start with: the templates that are off, and those that are coming soon. */
export async function listClosedTemplateIds(isPremium: boolean): Promise<TemplateId[]> {
  const soon = TEMPLATE_IDS.filter((id) => isComingSoon(id, isPremium));
  return [...new Set([...(await listOffTemplateIds()), ...soon])];
}

/** After a switch, outside a server action. Every page looks again, so none keeps a template that is off. */
export function expireTemplates(): void {
  revalidateTag(TEMPLATES_TAG, { expire: 0 });
}

/**
 * What a page wears now: its own template, or the fallback while that one is off. The choice itself is
 * not touched, so a page gets its own look back when the template is switched on again.
 */
export function toWorn<Page extends Pick<PublishedSnapshot, 'templateId'>>(
  page: Page,
  off: readonly TemplateId[],
): Page {
  return off.includes(page.templateId) ? { ...page, templateId: DEFAULT_TEMPLATE_ID } : page;
}

/**
 * What publishing a page puts live. The choice itself, also while its template is off, so it comes back with the
 * template. But not a choice that needs a pass its owner has not got, or one that nobody can make yet: it would
 * be live for free on the day the template is switched on.
 */
export function toPublishable<Page extends Pick<PublishedSnapshot, 'templateId'>>(
  page: Page,
  off: readonly TemplateId[],
  isPremium: boolean,
): Page {
  const isHeldBack = HELD_TEMPLATE_IDS.some((id) => id === page.templateId);
  const needsMore = isPremiumTemplate(page.templateId) || isHeldBack;
  return needsMore && !isPremium ? toWorn(page, off) : page;
}
