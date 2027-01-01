import { z } from 'zod';

import { ActionFailure } from '@/lib/action-failure';
import type { ActionErrorCode } from '@/lib/action-result';

const errorSchema = z.object({ error: z.object({ code: z.string(), message: z.string() }) });
const updatedSchema = z.object({ slug: z.string() });

type LiveUpdate = {
  portfolioId: string;
  isAutomatic: boolean;
  /** The saved version that is meant. Left out when the browser is closing and cannot wait for it. */
  baseUpdatedAt?: string;
};

/** Asks the server to bring the live page up to date. It gets there even when the tab closes. */
export async function requestLiveUpdate(update: LiveUpdate): Promise<{ slug: string }> {
  const response = await fetch('/api/portfolios/live', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(update),
  });
  const payload: unknown = await response.json().catch(() => null);
  if (response.ok) return updatedSchema.parse(payload);
  const known = errorSchema.safeParse(payload);
  if (known.success)
    throw new ActionFailure(known.data.error.message, known.data.error.code as ActionErrorCode);
  throw new Error('The live page could not be updated.');
}
