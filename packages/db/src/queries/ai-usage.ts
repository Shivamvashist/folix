import { getPreviousRange, type StatsRange } from '@folix/schema/admin-range';
import { desc, type SQL, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { aiUsage } from '../schema/ai-usage';
import { users } from '../schema/auth';
import { aiPrices } from '../schema/usage';
import { type AdminActor, type TimeCursor, writeAudit } from './admin-audit';
import { isWithin, toStep } from './stats';

export type AiUsage = Omit<typeof aiUsage.$inferInsert, 'id' | 'createdAt' | 'userId'>;

/** Writes down one call to a model, for the bill and for finding out why it failed. */
export async function recordAiUsage(db: Database, userId: string, usage: AiUsage): Promise<void> {
  await db.insert(aiUsage).values({ ...usage, userId });
}

/** Calls with what each one cost, at the price of its time. `cost` is null when the model had none yet. */
const pricedCalls = (where: SQL) => sql`(
  select ${aiUsage.id} as id, ${aiUsage.userId} as user_id, ${aiUsage.model} as model,
    ${aiUsage.outcome} as outcome, ${aiUsage.inputTokens} as input, ${aiUsage.outputTokens} as output,
    ${aiUsage.durationMs} as ms, ${aiUsage.feature} as feature, ${aiUsage.createdAt} as at, (
      select round((${aiUsage.inputTokens}::numeric * ${aiPrices.inputMicros}
        + ${aiUsage.outputTokens}::numeric * ${aiPrices.outputMicros}) / 1000000)
      from ${aiPrices}
      where ${aiPrices.model} = ${aiUsage.model} and ${aiPrices.validFrom} <= ${aiUsage.createdAt}
      order by ${aiPrices.validFrom} desc limit 1
    ) as cost
  from ${aiUsage} where ${where}
) calls`;

type Totals = {
  calls: number;
  failedCalls: number;
  inputTokens: number;
  outputTokens: number;
  costMicros: number;
};

const TOTALS = sql`count(*)::int as calls, count(*) filter (where outcome <> 'ok')::int as "failedCalls",
  coalesce(sum(input), 0)::float8 as "inputTokens", coalesce(sum(output), 0)::float8 as "outputTokens",
  coalesce(sum(cost), 0)::float8 as "costMicros"`;

const NOTHING: Totals = { calls: 0, failedCalls: 0, inputTokens: 0, outputTokens: 0, costMicros: 0 };

type Extras = {
  unpricedCalls: number;
  /** Calls of which the provider said what they used. */
  countedCalls: number;
  /** Those of them with a price. */
  billedCalls: number;
  medianMs: number;
  slowMs: number;
};

/** What the AI was used for and what that cost, for a window. */
export async function getAiOverview(db: Database, range: StatsRange) {
  const before = getPreviousRange(range);
  const calls = pricedCalls(isWithin(aiUsage.createdAt, range.from, range.to));
  const [totals, previous, allTime, steps, outcomes, models, topUsers, prices] = await Promise.all([
    db.execute<Totals & Extras>(sql`
      select ${TOTALS}, count(*) filter (where cost is null)::int as "unpricedCalls",
        count(*) filter (where input + output > 0)::int as "countedCalls",
        count(*) filter (where input + output > 0 and cost is not null)::int as "billedCalls",
        coalesce(round(percentile_cont(0.5) within group (order by ms)), 0)::int as "medianMs",
        coalesce(round(percentile_cont(0.95) within group (order by ms)), 0)::int as "slowMs"
      from ${calls}
    `),
    db.execute<Totals>(
      sql`select ${TOTALS} from ${pricedCalls(isWithin(aiUsage.createdAt, before.from, before.to))}`,
    ),
    db.execute<Totals>(sql`select ${TOTALS} from ${pricedCalls(sql`true`)}`),
    db.execute<Totals & { bucket: string }>(sql`
      select ${toStep(range.interval, sql`(at at time zone 'utc')`)} as bucket, ${TOTALS} from ${calls} group by 1
    `),
    db.execute<{ outcome: string; calls: number }>(
      sql`select outcome, count(*)::int as calls from ${calls} group by 1 order by 2 desc, 1`,
    ),
    db.execute<Totals & { model: string }>(
      sql`select model, ${TOTALS} from ${calls} group by 1 order by calls desc, 1`,
    ),
    db.execute<{ userId: string; email: string; calls: number; costMicros: number }>(sql`
      select ${users.id} as "userId", ${users.email} as email, count(*)::int as calls,
        coalesce(sum(cost), 0)::float8 as "costMicros"
      from ${calls} join ${users} on ${users.id} = calls.user_id
      group by 1, 2 order by 4 desc, 3 desc, 1 limit 10
    `),
    db.select().from(aiPrices).orderBy(aiPrices.model, desc(aiPrices.validFrom)),
  ]);
  const now = totals.rows[0];
  return {
    totals: now ?? NOTHING,
    extras: now ?? { unpricedCalls: 0, countedCalls: 0, billedCalls: 0, medianMs: 0, slowMs: 0 },
    previous: previous.rows[0] ?? NOTHING,
    allTime: allTime.rows[0] ?? NOTHING,
    steps: steps.rows,
    outcomes: outcomes.rows,
    models: models.rows,
    topUsers: topUsers.rows,
    prices,
  };
}

/** What one account has used since it was made. */
export async function getAiUseOf(
  db: Database,
  userId: string,
): Promise<{ calls: number; costMicros: number }> {
  const { rows } = await db.execute<Totals>(
    sql`select ${TOTALS} from ${pricedCalls(sql`${aiUsage.userId} = ${userId}`)}`,
  );
  return rows[0] ?? NOTHING;
}

export type AiCall = {
  id: string;
  at: string;
  userId: string | null;
  feature: string;
  model: string;
  outcome: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  costMicros: number | null;
};

/** Single calls, the latest first. */
export async function listAiCalls(
  db: Database,
  { limit, after }: { limit: number; after?: TimeCursor },
): Promise<{ calls: AiCall[]; next: TimeCursor | null }> {
  const where = after
    ? sql`(${aiUsage.createdAt}, ${aiUsage.id}) < (${after.at}::timestamptz, ${after.id}::uuid)`
    : sql`true`;
  const { rows } = await db.execute<AiCall>(sql`
    select id, at::text as at, user_id as "userId", feature, model, outcome, input as "inputTokens",
      output as "outputTokens", ms as "durationMs", cost::float8 as "costMicros"
    from ${pricedCalls(where)} order by calls.at desc, id desc limit ${limit + 1}
  `);
  const calls = rows.slice(0, limit);
  const last = calls.at(-1);
  return { calls, next: rows.length > limit && last ? { at: last.at, id: last.id } : null };
}

type AiPrice = typeof aiPrices.$inferInsert;

/** Sets what a model costs from a moment on. The same moment again corrects the price. */
export async function setAiPrice(db: Database, price: AiPrice, by: AdminActor): Promise<boolean> {
  return db.transaction(async (tx) => {
    const rows = await tx
      .insert(aiPrices)
      .values(price)
      .onConflictDoUpdate({
        target: [aiPrices.model, aiPrices.validFrom],
        set: { inputMicros: price.inputMicros, outputMicros: price.outputMicros },
        setWhere: sql`(${aiPrices.inputMicros}, ${aiPrices.outputMicros})
          is distinct from (${price.inputMicros}::bigint, ${price.outputMicros}::bigint)`,
      })
      .returning({ model: aiPrices.model });
    if (rows.length > 0) await writeAudit(tx, by, { action: 'aiPriceSet', target: price.model });
    return rows.length > 0;
  });
}
