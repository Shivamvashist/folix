import type { PortfolioContent } from '@folix/schema';

import { toAnchorId } from '../parts';
import { readYears } from '../years';

/** One line in the sky: a role or a project, from the year it began to the year it ended. */
export type Trail = {
  /** The id of the text on the page it stands for. */
  targetId: string;
  label: string;
  /** Tools named there, lower case, to look skills up by. */
  tools: readonly string[];
  start: number;
  end: number;
};

export type Sky = {
  first: number;
  last: number;
  /** From the innermost ring to the outermost: the further back in time, the closer to the pole. */
  trails: readonly Trail[];
};

/** A year is read in its middle, and a trail runs to the end of its last one. */
export const MIDYEAR = 0.45;
const YEAR_END = 0.9;

/** Longer labels would wrap around their ring. */
const LABEL_LENGTH = 34;

export const toToolKey = (tool: string) => tool.trim().toLowerCase();

/** The sky over a career. Only what has a year in it is drawn, and never from a guess. */
export function buildSky(content: PortfolioContent): Sky | null {
  const years = readYears(content);
  if (!years) return null;
  const known = new Map(
    [
      ...content.projects.map((project) => ({
        id: toAnchorId('work', project.id),
        label: project.title.text,
        stack: project.stack,
      })),
      ...content.experience.map((job) => ({
        id: toAnchorId('role', job.id),
        label: job.company.trim() || job.role,
        stack: job.stack,
      })),
    ].map((piece) => [piece.id, piece] as const),
  );
  const trails = years.spans.flatMap(({ targetId, start, end }) => {
    const piece = known.get(targetId);
    if (!piece) return [];
    const label = shorten(piece.label.trim() || 'Untitled');
    return [{ targetId, label, tools: piece.stack.map(toToolKey), start, end: end + YEAR_END }];
  });
  return {
    first: years.first,
    last: years.last,
    trails: trails.sort((one, other) => one.end - other.end || one.start - other.start),
  };
}

function shorten(label: string): string {
  if (label.length <= LABEL_LENGTH) return label;
  const cut = label.slice(0, LABEL_LENGTH - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 16)).trimEnd()}…`;
}

/** What was going on in a year. */
export function findCrossing(sky: Sky, year: number): Trail[] {
  return sky.trails.filter(({ start, end }) => start <= year && year <= end);
}

/** How far the sky turns in a year, in degrees. A short career fills the sky as a long one does. */
export function getDegreesPerYear({ first, last }: Sky): number {
  return Math.min(44, 318 / (last - first + 1));
}

export type Layout = {
  poleX: number;
  poleY: number;
  /** Radius of the innermost and the outermost ring. */
  inner: number;
  outer: number;
  /** How strongly trails are drawn: where they have to share the screen with text, much less. */
  strength: number;
};

const WIDE = 900;
/** Where the column of text ends on a wide page, in pixels. */
const COLUMN = 800;
const mix = (from: number, to: number, at: number) => from + (to - from) * at;

/**
 * Where the pole star stands, in pixels. It opens beside the name, and drifts to the edge as the
 * page is read (`away`, 0 to 1), so the text has the sky to one side.
 */
export function getLayout(width: number, height: number, away: number): Layout {
  const isWide = width >= WIDE;
  const outer = isWide ? Math.min(height * 0.41, width * 0.27) : Math.min(width * 0.43, height * 0.27);
  // Beside the text there is only so much room, and the trails stay out of the column.
  const beside = isWide ? Math.max(180, Math.min(outer * 1.35, width * 0.92 - COLUMN)) : outer * 1.15;
  const grown = mix(outer, beside, away);
  return {
    poleX: width * mix(isWide ? 0.67 : 0.5, isWide ? 0.92 : 1.02, away),
    poleY: height * mix(isWide ? 0.54 : 0.38, isWide ? 0.46 : 0.1, away),
    inner: grown * 0.3,
    outer: grown,
    strength: mix(1, isWide ? 0.65 : 0.35, away),
  };
}

/** The radius of a ring by its place in the list. */
export function getRadius({ inner, outer }: Layout, index: number, count: number): number {
  return count < 2 ? outer : mix(inner, outer, index / (count - 1));
}
