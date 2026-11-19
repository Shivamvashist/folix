import { getSlugHolder } from '@folix/db';
import { getSlugIssue, normalizeSlug } from '@folix/schema';
import { z } from 'zod';

import type { SlugAvailability } from '@/lib/slug-availability';
import { SLUG_ISSUE_MESSAGES } from '@/lib/slug-messages';
import { getCurrentUser } from '@/server/auth/session';
import { db } from '@/server/db';

const NO_STORE = { 'Cache-Control': 'no-store' };

const querySchema = z.object({
  slug: z.string().max(100),
  portfolioId: z.uuid(),
});

/**
 * Whether an address can be claimed, for the live check while the owner types. Signed-in only,
 * and it reveals no more than publishing would: free or not.
 */
export async function GET(request: Request): Promise<Response> {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json(
      { error: { code: 'unauthenticated', message: 'Sign in to check an address.' } },
      { status: 401, headers: NO_STORE },
    );
  }

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) {
    return Response.json(
      { error: { code: 'validation', message: 'That address could not be checked.' } },
      { status: 400, headers: NO_STORE },
    );
  }

  const slug = normalizeSlug(parsed.data.slug);
  const issue = getSlugIssue(slug);
  if (issue) {
    const body: SlugAvailability = { slug, status: 'invalid', message: SLUG_ISSUE_MESSAGES[issue] };
    return Response.json(body, { headers: NO_STORE });
  }

  const holder = await getSlugHolder(db, slug, parsed.data.portfolioId);
  const body: SlugAvailability =
    holder === 'free'
      ? { slug, status: 'available', message: 'Available' }
      : holder === 'self'
        ? { slug, status: 'yours', message: 'This is your address' }
        : { slug, status: 'taken', message: 'That address is taken. Try another.' };
  return Response.json(body, { headers: NO_STORE });
}
