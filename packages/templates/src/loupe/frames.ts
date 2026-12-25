import type { PortfolioContent, SectionId } from '@folix/schema';

import { getVisibleSections, toAnchorId } from '../parts';

/**
 * One exposure on the sheet: a page of the career, photographed down to the size of a stamp. It
 * holds only what fits in a frame. The full text is the page itself.
 */
export type Frame = {
  /** The id of the full text on the page. */
  targetId: string;
  title: string;
  /** The small line at the top: a year, a period, or what kind of page this is. */
  note: string;
  lines: readonly string[];
  /** Tools named here, lower case, to look skills up by. */
  tools: readonly string[];
};

/** A frame has room for about this many characters of running text. */
const ROOM = 620;

export const toToolKey = (tool: string) => tool.trim().toLowerCase();

/** Every page of the sheet, in reading order. The about page always comes first. */
export function buildFrames(content: PortfolioContent): Frame[] {
  const visible = getVisibleSections(content);
  const about = visible.includes('about') ? [toAboutFrame(content)] : [];
  return [...about, ...visible.filter((id) => id !== 'about').flatMap((id) => toFrames(id, content))];
}

function toAboutFrame({ basics }: PortfolioContent): Frame {
  return {
    targetId: 'about',
    title: basics.headline.text.trim() || 'About',
    note: basics.location,
    lines: trim([basics.bio.text]),
    tools: [],
  };
}

function toFrames(id: SectionId, content: PortfolioContent): Frame[] {
  switch (id) {
    case 'projects':
      return content.projects.map((project) => ({
        targetId: toAnchorId('work', project.id),
        title: project.title.text.trim() || 'Untitled project',
        note: project.year,
        lines: trim([
          ...project.highlights.map((point) => point.text),
          ...project.subsections.map((part) => part.body.text),
        ]),
        tools: project.stack.map(toToolKey),
      }));
    case 'experience':
      return content.experience.map((job) => ({
        targetId: toAnchorId('role', job.id),
        title: [job.role, job.company].filter((part) => part.trim() !== '').join(', ') || 'Untitled role',
        note: job.period,
        lines: trim(job.highlights.map((point) => point.text)),
        tools: job.stack.map(toToolKey),
      }));
    case 'skills':
      return content.skills.length === 0
        ? []
        : [
            {
              targetId: 'skills',
              title: 'Skills',
              note: 'Index',
              lines: trim(content.skills.map((group) => [group.group, group.items.join(', ')].join(': '))),
              tools: [],
            },
          ];
    case 'education':
      return content.education.length === 0
        ? []
        : [
            {
              targetId: 'education',
              title: 'Education',
              note: content.education[0]?.period ?? '',
              lines: trim(
                content.education.map((item) =>
                  [item.qualification, item.school, item.period].filter(Boolean).join(', '),
                ),
              ),
              tools: [],
            },
          ];
    case 'contact':
      return [
        {
          targetId: 'contact',
          title: 'Get in touch',
          note: content.basics.availability,
          lines: trim([content.contact.invitation]),
          tools: [],
        },
      ];
    case 'about':
      return [];
  }
}

/** Keeps whole lines until the frame is full, then cuts the last one. */
function trim(lines: readonly string[]): string[] {
  const kept: string[] = [];
  let room = ROOM;
  for (const line of lines) {
    if (room <= 0) break;
    if (line.trim() === '') continue;
    kept.push(line.slice(0, room));
    room -= line.length;
  }
  return kept;
}

/** How a sheet is divided. `aspect` is its width over its height. */
export type Grid = { columns: number; rows: number; aspect: number };

/**
 * Sheet sizes from few large exposures to many small ones, so that no row is ever left blank. A
 * portfolio has at most 28 pages. The `aspect` keeps the frames close to square on all of them.
 */
const GRIDS: readonly Grid[] = [
  { columns: 3, rows: 1, aspect: 1.8 },
  { columns: 3, rows: 2, aspect: 1.2 },
  { columns: 3, rows: 3, aspect: 0.93 },
  { columns: 4, rows: 3, aspect: 0.93 },
  { columns: 5, rows: 3, aspect: 1.12 },
  { columns: 5, rows: 4, aspect: 0.93 },
  { columns: 6, rows: 4, aspect: 1.08 },
  { columns: 6, rows: 5, aspect: 0.93 },
];

/** The smallest sheet everything fits on, so there are a few spare exposures and never a crowd. */
export function toGrid(count: number): Grid {
  const fitting = GRIDS.find(({ columns, rows }) => columns * rows >= count);
  return fitting ?? { columns: 6, rows: Math.ceil(count / 6), aspect: 0.93 };
}

export type Span = { targetId: string; start: number; end: number };
export type Years = { first: number; last: number; spans: Span[] };

const YEAR = /\b(19|20)\d{2}\b/g;
const ONGOING = /now|present|today|current|ongoing/i;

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
