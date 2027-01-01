'use server';

import { recordPremiumEvent } from '@folix/db';
import { PASS_IDS } from '@folix/schema';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { limitAction } from '@/server/rate-limit/limit-action';

const inputSchema = z.strictObject({ pass: z.enum(PASS_IDS) });

/**
 * Notes that somebody wants a pass, to write to them when it is on sale. With a price, this is where the
 * payment page of the provider is opened (docs/planning/PREMIUM-PLAN.md, section 8).
 */
export async function wantPassAction(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const overuse = await limitAction('wantPass', user.id);
  if (overuse) return overuse;
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'That pass does not exist.');
  const { pass } = parsed.data;
  await recordPremiumEvent(db, {
    userId: user.id,
    feature: null,
    place: 'premium',
    step: 'wanted',
    detail: pass,
  });
  return ok();
}
