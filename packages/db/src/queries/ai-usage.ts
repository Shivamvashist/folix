import type { Database } from '../client';
import { aiUsage } from '../schema/ai-usage';

export type AiUsage = Omit<typeof aiUsage.$inferInsert, 'id' | 'createdAt' | 'userId'>;

/** Writes down one call to a model, for the bill and for finding out why it failed. */
export async function recordAiUsage(db: Database, userId: string, usage: AiUsage): Promise<void> {
  await db.insert(aiUsage).values({ ...usage, userId });
}
