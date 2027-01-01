/** Sums over days, for the dashboard. The numbers come from the server as one list per page. */

/** How far back the dashboard can look, in days. */
export const ACTIVITY_RANGES = [7, 30, 90] as const;
export type ActivityRange = (typeof ACTIVITY_RANGES)[number];

/** How many days to read for a range: twice as many, so that it has one of the same length before it. */
export const toActivityDays = (range: number): number => 2 * range;

export type PeriodSummary = {
  /** The days of the range, oldest first. */
  values: number[];
  total: number;
  /** Against the same number of days before, in percent. Null when there was nothing before. */
  change: number | null;
  /** The first day with the most, or null when every day is empty. */
  best: { index: number; value: number } | null;
};

export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** Adds lists of days together, day by day. */
export function addDays(lists: readonly (readonly number[])[], length: number): number[] {
  return Array.from({ length }, (_, index) => sum(lists.map((list) => list[index] ?? 0)));
}

export function summarisePeriod(days: readonly number[], range: number): PeriodSummary {
  const values = days.slice(-range);
  const total = sum(values);
  const previous = sum(days.slice(-2 * range, -range));
  const most = Math.max(0, ...values);
  return {
    values,
    total,
    change: previous === 0 ? null : Math.round(((total - previous) / previous) * 100),
    best: most === 0 ? null : { index: values.indexOf(most), value: most },
  };
}

/**
 * Where the scale of a chart ends: a clean number at or above `value`, with a whole number in the
 * middle, because half a visit does not exist.
 */
export function getChartTop(value: number): number {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 4, 6, 8, 10].find((multiple) => multiple * power >= value) ?? 10;
  return step * power;
}
