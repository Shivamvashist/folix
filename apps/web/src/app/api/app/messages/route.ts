import { MESSAGE_SEARCH_MAX, MESSAGE_SORTS, MESSAGE_VIEWS } from '@folix/schema';
import { z } from 'zod';

import { answerAppRead } from '@/server/app-data/app-route';
import { readMessages } from '@/server/engagement/messages-data';

const querySchema = z.object({
  view: z.enum(MESSAGE_VIEWS),
  sort: z.enum(MESSAGE_SORTS),
  search: z.string().trim().max(MESSAGE_SEARCH_MAX).optional(),
  portfolioId: z.uuid().optional(),
  /** The last message already shown. Left out for the start of the list. */
  afterId: z.uuid().optional(),
  afterTime: z.iso.datetime().optional(),
});

/** The owner's messages that match, a page at a time. */
export async function GET(request: Request): Promise<Response> {
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) {
    return Response.json(
      { error: { code: 'validation', message: 'Those messages could not be found.' } },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
  const { afterId, afterTime, search, ...query } = parsed.data;
  const after = afterId && afterTime ? { id: afterId, createdAt: new Date(afterTime) } : undefined;
  return answerAppRead((user) => readMessages(user.id, { ...query, search: search || undefined }, after));
}
