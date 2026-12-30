import { z } from 'zod';

/** The window of a chart. Days are UTC everywhere, as visits are counted. */

export const STATS_INTERVALS = ['day', 'week', 'month'] as const;
export type StatsInterval = (typeof STATS_INTERVALS)[number];

const DEFAULT_DAYS = 28;
export const MAX_RANGE_DAYS = 400;
const DAY_MS = 86_400_000;

export const statsQuerySchema = z.strictObject({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  interval: z.enum(STATS_INTERVALS).optional(),
});

export type StatsRange = { from: string; to: string; interval: StatsInterval };

const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, days: number) => toDay(toMs(day) + days * DAY_MS);
/** Both ends count. */
export const countDays = (from: string, to: string) => Math.round((toMs(to) - toMs(from)) / DAY_MS) + 1;

/**
 * The window that is meant: the last 28 days unless said otherwise. Somebody ahead of UTC may ask for a
 * tomorrow, so the end is never later than today. Null when it is the wrong way round or too long.
 */
export function resolveRange(query: z.infer<typeof statsQuerySchema>, now: Date): StatsRange | null {
  const today = toDay(now.getTime());
  const to = query.to && query.to < today ? query.to : today;
  const from = query.from ?? addDays(to, 1 - DEFAULT_DAYS);
  const start = from > today ? today : from;
  if (start > to) return null;
  const days = countDays(start, to);
  if (days > MAX_RANGE_DAYS) return null;
  return {
    from: start,
    to,
    interval: query.interval ?? (days <= 92 ? 'day' : days <= 250 ? 'week' : 'month'),
  };
}

/** The window of the same length right before this one, to compare with. */
export function getPreviousRange({ from, to, interval }: StatsRange): StatsRange {
  const days = countDays(from, to);
  return { from: addDays(from, -days), to: addDays(from, -1), interval };
}

/** The first day of the bucket a day falls in. Weeks start on Monday, as in Postgres. */
export function toBucket(day: string, interval: StatsInterval): string {
  if (interval === 'day') return day;
  if (interval === 'month') return `${day.slice(0, 7)}-01`;
  const weekday = (new Date(toMs(day)).getUTCDay() + 6) % 7;
  return addDays(day, -weekday);
}

/** Every bucket of a window in order, the empty ones included, so a chart has no holes. */
export function listBuckets({ from, to, interval }: StatsRange): string[] {
  const buckets: string[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const bucket = toBucket(day, interval);
    if (buckets.at(-1) !== bucket) buckets.push(bucket);
  }
  return buckets;
}
