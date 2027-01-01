import 'server-only';

import { createCvModel, CV_MODEL_ID, type CvModel, type ModelCall } from '@folix/ai';
import { recordAiUsage } from '@folix/db';
import { after } from 'next/server';

import { env } from '@/env';
import { db } from '@/server/db';
import { checkRateLimit, EVERYONE } from '@/server/rate-limit/rate-limit';

/**
 * The model that reads this person's CV. Null when there is no key, or when they or all of us together
 * have used up today's share: the built-in rules then read it. Reading a CV is the only thing a model is used for.
 */
export async function getCvModel(userId: string): Promise<CvModel | null> {
  if (!env.GEMINI_API_KEY) return null;
  if (!(await checkRateLimit('cvModel', userId)).isAllowed) return null;
  if (!(await checkRateLimit('cvModelAll', EVERYONE)).isAllowed) {
    console.warn('[ai] the daily limit for everyone is reached: the built-in rules read CVs until tomorrow');
    return null;
  }
  return {
    model: createCvModel(env.GEMINI_API_KEY),
    id: CV_MODEL_ID,
    onCall: (call) => after(() => record(userId, call)),
  };
}

/** Counts only, never what was read. A failure here must not cost the person their upload. */
async function record(userId: string, call: ModelCall): Promise<void> {
  try {
    await recordAiUsage(db, userId, { feature: 'readCv', ...call });
  } catch (error) {
    console.error('[ai] could not record a call', error);
  }
}
