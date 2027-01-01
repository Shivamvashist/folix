import type { VisitSource } from '@folix/schema';

/** A name of the site, with any country ending. `google.co.in` counts, `notgoogle.com` does not. */
const SEARCH =
  /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|baidu|yandex|startpage|qwant|kagi|brave)\.[a-z.]+$/;
const SOCIAL =
  /(^|\.)(linkedin|lnkd|twitter|x|t|facebook|fb|instagram|reddit|youtube|threads|bsky|pinterest|discord|whatsapp|telegram|ycombinator|producthunt|dribbble|behance)\.[a-z.]+$/;
/** Pages of ours. Anything else on our own site is somebody's portfolio. */
const OWN_PATH =
  /^\/($|(app|login|how-it-works|waitlist|privacy|terms|report|preview|lab|styleguide|api)(\/|$))/;

/**
 * The kind of place a visit came from. Only this word leaves the browser, never the address itself.
 */
export function getVisitSource(referrer: string, ownOrigin: string): VisitSource {
  if (!URL.canParse(referrer)) return 'direct';
  const from = new URL(referrer);
  if (from.origin === ownOrigin) return OWN_PATH.test(from.pathname) ? 'direct' : 'portfolio';
  // Coming back from signing in.
  if (from.hostname === 'accounts.google.com' || from.hostname === 'github.com') return 'direct';
  if (SEARCH.test(from.hostname)) return 'search';
  return SOCIAL.test(from.hostname) ? 'social' : 'other';
}
