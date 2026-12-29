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
