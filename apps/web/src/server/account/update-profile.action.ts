'use server';

import { TEXT_LIMITS } from '@folix/schema';
import { headers } from 'next/headers';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { auth } from '@/server/auth/auth';
import { requireUser } from '@/server/auth/session';

const inputSchema = z.strictObject({
  name: z
    .string()
    .transform((value) => value.replace(/\s+/g, ' ').trim())
    .pipe(
      z
        .string()
        .min(1, 'Enter your name.')
        .max(TEXT_LIMITS.name, `Use ${TEXT_LIMITS.name} characters or fewer.`),
    ),
});

/**
 * Updates the account's basic details. Email is not editable here: it is how the person
 * signs in, so changing it needs its own verified flow.
 */
export async function updateProfileAction(input: unknown): Promise<ActionResult<{ name: string }>> {
  await requireUser();
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Check your details.';
    return fail('validation', message, { name: [message] });
  }

  try {
    await auth.api.updateUser({ headers: await headers(), body: { name: parsed.data.name } });
  } catch (error) {
    console.error('[account] profile update failed', error);
    return fail('internal', 'Your details could not be saved. Try again in a moment.');
  }
  return ok({ name: parsed.data.name });
}
