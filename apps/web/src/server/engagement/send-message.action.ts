'use server';

import { createMessage } from '@folix/db';
import { MESSAGE_LIMITS, messageInputSchema, normalizeSlug, SLUG_PATTERN } from '@folix/schema';
import { headers } from 'next/headers';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { db } from '@/server/db';
import { getClientAddress, hashVisitor } from '@/server/engagement/visitor';

/**
 * Sends a visitor's message to the owner of a public page. Public: no sign-in. Limits are
 * enforced in the database write: three messages an hour from one visitor (by hashed address)
 * and forty a day to one page. Email alerts to the owner arrive with Resend (STATUS.md).
 */
export async function sendMessageAction(input: unknown): Promise<ActionResult> {
  const parsed = messageInputSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      (fieldErrors[key] ??= []).push(issue.message);
    }
    return fail('validation', 'Check the highlighted fields.', fieldErrors);
  }

  // A bot filled the hidden field: answer as if it worked, store nothing.
  if (parsed.data.website.trim() !== '') return ok();

  const slug = normalizeSlug(parsed.data.slug);
  if (!SLUG_PATTERN.test(slug)) return fail('notFound', 'That page does not exist.');

  const result = await createMessage(db, {
    slug,
    senderName: parsed.data.name,
    senderEmail: parsed.data.email,
    body: parsed.data.body,
    senderHash: hashVisitor(getClientAddress(await headers())),
    limits: MESSAGE_LIMITS,
  });
  if (result.ok) return ok();

  switch (result.reason) {
    case 'notFound':
      return fail('notFound', 'That page is not public any more.');
    case 'closed':
      return fail('forbidden', 'This page is not taking messages right now.');
    case 'senderLimit':
      return fail('rateLimited', 'You have sent a few messages already. Try again in an hour.');
    case 'pageLimit':
      return fail('rateLimited', 'This page has had a lot of messages today. Try again tomorrow.');
  }
}
