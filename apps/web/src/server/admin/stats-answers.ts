import 'server-only';

import {
  countActiveUsers,
  countTemplateUse,
  getAiOverview,
  getBreakdowns,
  getStanding,
  listAiCalls,
  listMetrics,
} from '@folix/db';
import { type AiOverview, FOLIX_METRICS, type Overview } from '@folix/schema/admin';
import { listBuckets, resolveRange, type StatsRange } from '@folix/schema/admin-range';

import { AdminError } from '@/server/admin/admin-error';
import { readCursor, toInstant, writeCursor } from '@/server/admin/cursor';
import { db } from '@/server/db';

/** Puts the numbers of the admin panel's charts together. */

type RangeQuery = Parameters<typeof resolveRange>[0];

function readRange(query: RangeQuery, now: Date): StatsRange {
  const range = resolveRange(query, now);
  if (!range)
    throw new AdminError('validation', 'Ask for a window of at most 400 days, with its start first.');
  return range;
}

/** One number for every step, a zero where nothing happened. */
export function toSeries<Row extends { bucket: string }>(
  buckets: readonly string[],
  rows: readonly Row[],
  pick: (row: Row) => number,
): number[] {
  const totals = new Map<string, number>();
  for (const row of rows) totals.set(row.bucket, (totals.get(row.bucket) ?? 0) + pick(row));
  return buckets.map((bucket) => totals.get(bucket) ?? 0);
}

export async function getOverviewAnswer(query: RangeQuery, now: Date): Promise<Overview> {
  const range = readRange(query, now);
  const [metrics, active, standing, breakdowns, templates] = await Promise.all([
    listMetrics(db, range),
    countActiveUsers(db, range),
    getStanding(db),
    getBreakdowns(db, range),
    countTemplateUse(db),
  ]);
  const buckets = listBuckets(range);
  const perMetric = FOLIX_METRICS.map((metric) => {
    if (metric === 'activeUsers') {
      const { value, previous, steps } = active;
      return { metric, compared: { value, previous }, series: toSeries(buckets, steps, (row) => row.total) };
    }
    const rows = metrics.filter((row) => row.metric === metric);
    const current = rows.filter((row) => row.isCurrent);
    const sum = (list: typeof rows) => list.reduce((total, row) => total + row.total, 0);
    return {
      metric,
      compared: { value: sum(current), previous: sum(rows) - sum(current) },
      series: toSeries(buckets, current, (row) => row.total),
    };
  });
  return {
    range: { ...range, timeZone: 'UTC' },
    now: standing,
    totals: Object.fromEntries(perMetric.map((row) => [row.metric, row.compared])) as Overview['totals'],
    buckets,
    series: Object.fromEntries(perMetric.map((row) => [row.metric, row.series])) as Overview['series'],
    ...breakdowns,
    templates,
  };
}

const perCall = (total: number, calls: number) => (calls === 0 ? 0 : Math.round(total / calls));

export async function getAiOverviewAnswer(query: RangeQuery, now: Date): Promise<AiOverview> {
  const range = readRange(query, now);
  const { extras, steps, prices, ...rest } = await getAiOverview(db, range);
  const buckets = listBuckets(range);
  return {
    ...rest,
    range: { ...range, timeZone: 'UTC' },
    perCall: {
      inputTokens: perCall(rest.totals.inputTokens, extras.countedCalls),
      outputTokens: perCall(rest.totals.outputTokens, extras.countedCalls),
      costMicros: perCall(rest.totals.costMicros, extras.billedCalls),
      medianMs: extras.medianMs,
      slowMs: extras.slowMs,
    },
    unpricedCalls: extras.unpricedCalls,
    uncountedCalls: rest.totals.calls - extras.countedCalls,
    buckets,
    series: {
      calls: toSeries(buckets, steps, (row) => row.calls),
      costMicros: toSeries(buckets, steps, (row) => row.costMicros),
      inputTokens: toSeries(buckets, steps, (row) => row.inputTokens),
      outputTokens: toSeries(buckets, steps, (row) => row.outputTokens),
    },
    prices: prices.map((price) => ({ ...price, validFrom: price.validFrom.toISOString() })),
  };
}

export async function listAiCallsAnswer({ cursor, limit }: { cursor?: string; limit: number }) {
  const { calls, next } = await listAiCalls(db, { limit, after: readCursor(cursor) });
  return {
    calls: calls.map((call) => ({ ...call, at: toInstant(call.at) ?? call.at })),
    nextCursor: writeCursor(next),
  };
}
