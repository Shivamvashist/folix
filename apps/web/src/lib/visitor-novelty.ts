import type { VisitorNovelty } from '@folix/schema';

const KEY = 'folix:last-counted';
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * For what somebody is new who was last counted on `last`. Both are days like `2027-01-02`, which sort
 * as text. A day in the future comes from a clock that was wrong, and is not taken for a new visitor.
 */
export function getNovelty(last: string | null, today: string): VisitorNovelty | null {
  if (last === null || !DAY_PATTERN.test(last)) return 'ever';
  if (last >= today) return null;
  return last.slice(0, 7) === today.slice(0, 7) ? 'day' : 'month';
}

/**
 * The same for the person at this browser, who is counted from now on. The browser remembers one day,
 * and nothing that could tell people apart, so the server never learns who came back.
 */
export function takeNovelty(): VisitorNovelty | null {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const novelty = getNovelty(window.localStorage.getItem(KEY), today);
    window.localStorage.setItem(KEY, today);
    return novelty;
  } catch {
    // Storage is blocked. Better to miss this visitor than to count them as new every time.
    return null;
  }
}
