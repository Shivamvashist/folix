'use server';

import { createReport, findPublishedBySlug, REPORT_REASONS } from '@folix/db';
import { normalizeSlug, SLUG_PATTERN } from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { db } from '@/server/db';
import { checkVisitorRateLimit } from '@/server/rate-limit/rate-limit';

/** Open reports one page can collect before further ones are accepted but not stored. */
const MAX_OPEN_REPORTS_PER_PAGE = 25;

const inputSchema = z.strictObject({
  slug: z.string().max(100),
  reason: z.enum(REPORT_REASONS),
  details: z.string().max(1000),
  /** A field people never see. Bots that fill every field fill this one. */
  website: z.string().max(200),
});

/**
 * Stores a report about a public page. Public: no sign-in, and nothing about the reporter is kept
 * with it. One visitor can send a few an hour, and one page collects a fixed number of open
 * reports, so a script cannot flood the table.
 */
export async function submitReportAction(input: unknown): Promise<ActionResult> {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'Choose a reason, and keep details under 1,000 characters.');

  // A bot filled the hidden field: answer as if it worked, store nothing.
  if (parsed.data.website.trim() !== '') return ok();

  const slug = normalizeSlug(parsed.data.slug);
  if (!SLUG_PATTERN.test(slug)) return fail('notFound', 'That page does not exist.');
  if (!(await checkVisitorRateLimit('report')).isAllowed) {
    return fail('rateLimited', 'You have sent a lot of reports. Try again in an hour.');
  }
  const page = await findPublishedBySlug(db, slug);
  if (!page) return fail('notFound', 'That page is not public any more.');

  await createReport(db, {
    portfolioId: page.id,
    slug,
    reason: parsed.data.reason,
    details: parsed.data.details.trim(),
    maxOpen: MAX_OPEN_REPORTS_PER_PAGE,
  });
  return ok();
}
