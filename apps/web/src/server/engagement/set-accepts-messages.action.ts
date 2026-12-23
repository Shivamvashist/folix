'use server';

import { setAcceptsMessages } from '@folix/db';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { refreshPublicPages } from '@/server/portfolio/public-cache';

const inputSchema = z.strictObject({ portfolioId: z.uuid(), acceptsMessages: z.boolean() });

/** Shows or hides the "Send a message" button on the public page. Takes effect at once. */
export async function setAcceptsMessagesAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That setting is not valid.');

  const result = await setAcceptsMessages(db, user.id, parsed.data.portfolioId, parsed.data.acceptsMessages);
  if (!result) return fail('notFound', 'This portfolio no longer exists.');
  refreshPublicPages(parsed.data.portfolioId, [result.slug]);
  return ok();
}
