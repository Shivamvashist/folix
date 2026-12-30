import { createDemoContent, type PortfolioContent } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { getPitch, MOST_STRINGS, toCareer, tune } from './tuning';

function withStacks(stacks: string[][], skills: string[] = []): PortfolioContent {
  const demo = createDemoContent();
  const [project, group] = [demo.projects[0], demo.skills[0]];
  if (!project || !group) throw new Error('The demo has a project and a skill group.');
  return {
    ...demo,
    projects: stacks.map((stack, index) => ({ ...project, id: `p${index}`, year: `${2024 - index}`, stack })),
    experience: [],
    skills: [{ ...group, items: skills }],
  };
}

describe('tune', () => {
  it('gives the most used tool the first and heaviest string', () => {
    const { strings } = tune(withStacks([['Go', 'React'], ['react '], ['React', 'Postgres']], ['Chess']));
    expect(strings.slice(0, 4)).toEqual([
      { label: 'React', weight: 1 },
      { label: 'Go', weight: 1 / 3 },
      { label: 'Postgres', weight: 1 / 3 },
      { label: 'Chess', weight: 0 },
    ]);
  });

  it('finds the chord of a project, each string once', () => {
    const { tunes } = tune(withStacks([['Go', 'React', 'go'], ['React']]));
    expect(tunes[0]?.chord).toEqual([1, 0]);
  });

  it('counts a tool once for a project that lists it twice', () => {
    const { strings } = tune(withStacks([['Go', 'GO'], ['React'], ['React']]));
    expect(strings[0]?.label).toBe('React');
  });

  it('stays an instrument with nothing listed, and playable with far too much', () => {
    expect(tune(withStacks([])).strings).toHaveLength(6);
    const many = Array.from({ length: 40 }, (_, index) => `Tool ${index}`);
    const { strings, tunes } = tune(withStacks([many]));
    expect(strings).toHaveLength(MOST_STRINGS);
    expect(tunes[0]?.chord).toHaveLength(MOST_STRINGS);
  });
});

describe('toCareer', () => {
  it('plays from the first year to the last and leaves out what has no strings', () => {
    const { tunes } = tune(withStacks([['Go'], [], ['React']]));
    expect(toCareer(tunes).map(({ year }) => year)).toEqual([2022, 2024]);
  });
});

describe('getPitch', () => {
  it('goes up with every string', () => {
    const pitches = Array.from({ length: MOST_STRINGS }, (_, index) => getPitch(index));
    expect(pitches).toEqual([...pitches].sort((a, b) => a - b));
    expect(pitches[5]).toBeCloseTo(98 * 2);
  });
});
