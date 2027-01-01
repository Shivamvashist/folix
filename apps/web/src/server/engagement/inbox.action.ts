'use server';

import { deleteMessages, markAllMessagesRead, setMessagesStatus } from '@folix/db';
import { MESSAGE_STATUSES } from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { limitAction } from '@/server/rate-limit/limit-action';

const idsSchema = z.array(z.uuid()).min(1).max(100);
const statusSchema = z.strictObject({ messageIds: idsSchema, status: z.enum(MESSAGE_STATUSES) });
const deleteSchema = z.strictObject({ messageIds: idsSchema });

/** Marks the owner's messages read, unread or archived. Other accounts' messages are ignored. */
export async function setMessageStatusAction(input: unknown): Promise<ActionResult<{ changed: number }>> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That change is not valid.');
  const changed = await setMessagesStatus(db, user.id, parsed.data.messageIds, parsed.data.status);
  if (changed === 0) return fail('notFound', 'That message no longer exists.');
  return ok({ changed });
}

/** Marks every message of the owner read. None left to mark is also done. */
export async function markAllReadAction(): Promise<ActionResult<{ changed: number }>> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  return ok({ changed: await markAllMessagesRead(db, user.id) });
}

/** Deletes the owner's messages for good. */
export async function deleteMessagesAction(input: unknown): Promise<ActionResult<{ deleted: number }>> {
  const user = await requireUser();
  const overuse = await limitAction('change', user.id);
  if (overuse) return overuse;
  const parsed = deleteSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That change is not valid.');
  // None deleted means they were already gone, which is what was asked for.
  return ok({ deleted: await deleteMessages(db, user.id, parsed.data.messageIds) });
}
