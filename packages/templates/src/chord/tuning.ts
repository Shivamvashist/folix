import type { PortfolioContent } from '@folix/schema';

import { getVisibleSections, toAnchorId, toToolKey } from '../parts';
import { readYears } from '../years';

/** One string of the page: a tool, and how often it was reached for. */
export type StringOf = {
  label: string;
  /** 0 for a tool that is only listed, up to 1 for the one used most. Heavy strings are thick and low. */
  weight: number;
};

/** Something that can be played: a project, or a role held for some years. */
export type Tune = {
  id: string;
  title: string;
  /** The strings it is made of, by their place on the page, in the order the owner listed the tools. */
  chord: number[];
  /** How often it is struck: a role once for every year, a project once. */
  beats: number;
  /** The year it began, where one is given. */
  year: number | null;
};

export type Tuning = { strings: StringOf[]; tunes: Tune[] };

/** More strings than this stand too close together on a phone. */
export const MOST_STRINGS = 14;
/** Fewer than this is no instrument. Bare strings make up the rest. */
const FEWEST_STRINGS = 6;
const MOST_BEATS = 8;

/**
 * Strings the page: one for every tool, the most used one first, which is the thickest and the lowest.
 * Then finds the chord of every project and role, which is the tools it was made with.
 */
export function tune(content: PortfolioContent): Tuning {
  const visible = getVisibleSections(content);
  const roles = visible.includes('experience') ? content.experience : [];
  const projects = visible.includes('projects') ? content.projects : [];
  const listed = visible.includes('skills') ? content.skills.flatMap(({ items }) => items) : [];

  const uses = new Map<string, { label: string; count: number }>();
  const add = (tool: string, count: number) => {
    const key = toToolKey(tool);
    if (key === '') return;
    const known = uses.get(key);
    if (known) known.count += count;
    else uses.set(key, { label: tool.trim(), count });
  };
  for (const { stack } of [...projects, ...roles]) {
    // A tool that is written twice in one list was still used once.
    const once = new Map(stack.map((tool) => [toToolKey(tool), tool]));
    once.forEach((tool) => add(tool, 1));
  }
  listed.forEach((tool) => add(tool, 0));

  const picked = [...uses.entries()]
    // Sorting keeps the owner's order among tools used equally often.
    .sort(([, a], [, b]) => b.count - a.count)
    .slice(0, MOST_STRINGS);
  const most = Math.max(1, ...picked.map(([, { count }]) => count));
  const strings = picked.map(([, { label, count }]) => ({ label, weight: count / most }));
  while (strings.length < FEWEST_STRINGS) strings.push({ label: '', weight: 0 });

  const places = new Map(picked.map(([key], index) => [key, index]));
  const toChord = (stack: readonly string[]) => [
    ...new Set(
      stack.flatMap((tool) => {
        const place = places.get(toToolKey(tool));
        return place === undefined ? [] : [place];
      }),
    ),
  ];
  const spans = readYears(content)?.spans ?? [];
  const toTune = (id: string, title: string, stack: readonly string[], isRole: boolean): Tune => {
    const span = spans.find(({ targetId }) => targetId === id);
    const years = span ? span.end - span.start : 1;
    return {
      id,
      title,
      chord: toChord(stack),
      beats: isRole ? Math.max(1, Math.min(MOST_BEATS, years)) : 1,
      year: span?.start ?? null,
    };
  };
  return {
    strings,
    tunes: [
      ...projects.map((project) =>
        toTune(toAnchorId('work', project.id), project.title.text.trim(), project.stack, false),
      ),
      ...roles.map((role) =>
        toTune(toAnchorId('role', role.id), role.company.trim() || role.role.trim(), role.stack, true),
      ),
    ],
  };
}

/** Everything somebody did, from the first year to the last. What has no year comes where it is listed. */
export function toCareer(tunes: readonly Tune[]): Tune[] {
  return tunes
    .filter(({ chord }) => chord.length > 0)
    .sort((a, b) => (a.year === null || b.year === null ? 0 : a.year - b.year));
}

/** The place of a tool's string, or -1 where it has none. */
export const findString = (strings: readonly StringOf[], tool: string): number =>
  strings.findIndex(({ label }) => label !== '' && toToolKey(label) === toToolKey(tool));

/** Where a string stands, as a share of the width of the page. */
export const getPlace = (index: number, count: number): number => (index + 0.5) / count;

/** The steps of a scale of five notes, in which any strings sound well together. */
const STEPS = [0, 2, 4, 7, 9] as const;
const LOWEST = 98;

/** The pitch of a string in hertz: the first is the lowest. */
export function getPitch(index: number): number {
  const step = STEPS[index % STEPS.length] ?? 0;
  return LOWEST * 2 ** (Math.floor(index / STEPS.length) + step / 12);
}
