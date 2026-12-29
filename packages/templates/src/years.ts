import type { PortfolioContent } from '@folix/schema';

import { getVisibleSections, toAnchorId } from './parts';

type Span = { targetId: string; start: number; end: number };
export type Years = { first: number; last: number; spans: Span[] };

const YEAR = /\b(19|20)\d{2}\b/g;
const ONGOING = /\b(now|present|today|current|currently|ongoing)\b/i;

/**
 * The years a career covers, read from the periods and years as written. Null when there is too
 * little to draw. Something still going on runs to the last year found, never to a guess.
 */
export function readYears(content: PortfolioContent): Years | null {
  const visible = getVisibleSections(content);
  const dated = [
    ...(visible.includes('experience') ? content.experience : []).map((job) => ({
      targetId: toAnchorId('role', job.id),
      text: job.period,
    })),
    ...(visible.includes('projects') ? content.projects : []).map((project) => ({
      targetId: toAnchorId('work', project.id),
      text: project.year,
    })),
  ].map(({ targetId, text }) => ({
    targetId,
    isOngoing: ONGOING.test(text),
    years: (text.match(YEAR) ?? []).map(Number),
  }));
  const all = dated.flatMap(({ years }) => years);
  if (all.length < 2) return null;
  const [first, last] = [Math.min(...all), Math.max(...all)];
  if (first === last) return null;
  return {
    first,
    last,
    spans: dated.flatMap(({ targetId, years, isOngoing }) =>
      years.length === 0
        ? []
        : [{ targetId, start: Math.min(...years), end: isOngoing ? last : Math.max(...years) }],
    ),
  };
}
