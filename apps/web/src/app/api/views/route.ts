import { recordView } from '@folix/db';
import { normalizeSlug, SLUG_PATTERN } from '@folix/schema';
import { z } from 'zod';

import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { isAutomatedClient } from '@/server/engagement/visitor';
import { isFromOwnPage, readSmallBody } from '@/server/http/request-guard';
import { checkVisitorRateLimit } from '@/server/rate-limit/rate-limit';

const bodySchema = z.strictObject({ slug: z.string().max(100) });
const MAX_BODY_BYTES = 500;

function noContent(): Response {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Counts a visit to a public page. The page sends it once per browser session. The owner's own
 * visits and automated clients are not counted. Always answers 204: a visitor's page never
 * needs the result, and a uniform answer tells a script nothing.
 */
export async function POST(request: Request): Promise<Response> {
  if (isAutomatedClient(request.headers) || !isFromOwnPage(request)) return noContent();

  let raw: unknown;
  try {
    raw = JSON.parse((await readSmallBody(request, MAX_BODY_BYTES)) ?? '');
  } catch {
    return noContent();
  }
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) return noContent();
  const slug = normalizeSlug(parsed.data.slug);
  if (!SLUG_PATTERN.test(slug)) return noContent();

  try {
    if (!(await checkVisitorRateLimit('view')).isAllowed) return noContent();
    const viewer = await getCurrentUser();
    await recordView(db, slug, viewer?.id ?? null);
  } catch (error) {
    console.error('[views] could not record a visit', error);
  }
  return noContent();
}
