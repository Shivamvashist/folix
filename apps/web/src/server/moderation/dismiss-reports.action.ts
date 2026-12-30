'use server';

import { dismissReports } from '@folix/db';
import { z } from 'zod';

import { type ActionResult, fail, ok } from '@/lib/action-result';
import { findAdmin } from '@/server/auth/admin';
import { db } from '@/server/db';

const inputSchema = z.strictObject({ reportIds: z.array(z.uuid()).min(1).max(100) });

/**
 * Closes reports that need no action. It takes the reports that were on screen, so one that
 * arrives a moment later stays open. Admins only.
 */
export async function dismissReportsAction(input: unknown): Promise<ActionResult> {
  const admin = await findAdmin();
  if (!admin) return fail('forbidden', 'Only admins can do that.');
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail('validation', 'Those reports are not valid.');

  await dismissReports(db, parsed.data.reportIds, { via: 'app', actor: admin.id, note: '' });
  return ok();
}
