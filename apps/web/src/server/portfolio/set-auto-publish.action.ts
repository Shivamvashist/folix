'use server';

import { setAutoPublishes } from '@folix/db';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({ portfolioId: z.uuid(), autoPublishes: z.boolean() });

/** Whether edits to a live page go live by themselves. Publishes nothing by itself. */
export async function setAutoPublishAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That setting is not valid.');

  const isSaved = await setAutoPublishes(db, user.id, parsed.data.portfolioId, parsed.data.autoPublishes);
  return isSaved ? ok() : fail('notFound', 'This portfolio no longer exists.');
}
