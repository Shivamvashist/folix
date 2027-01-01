/** Text for people, the same on the server and in the browser. */

const DAY = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "Dec 26, 2026", in UTC, so the server and every browser say the same day. */
export function formatDay(date: Date | string): string {
  return DAY.format(new Date(date));
}

const LONG_DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** "26 December", for a day soon enough that nobody asks which year. */
export function formatLongDay(date: Date | string): string {
  return LONG_DAY.format(new Date(date));
}

const SHORT_DAY = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "Dec 26", for lists where the year would only be in the way. */
export function formatShortDay(date: Date | string): string {
  return SHORT_DAY.format(new Date(date));
}

const FULL_DAY = new Intl.DateTimeFormat('en', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/** "Sat, Dec 26". */
export function formatWeekday(date: Date | string): string {
  return FULL_DAY.format(new Date(date));
}

const NUMBER = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });

/** "940", "12.4K". */
export function formatCount(count: number): string {
  return NUMBER.format(count);
}

const MOMENT = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});

/** "Dec 26, 2026, 07:02 UTC". */
export function formatMoment(date: Date | string): string {
  return `${MOMENT.format(new Date(date))} UTC`;
}

/** "1 role", "3 roles". */
export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
