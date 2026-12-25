import { createDemoContent, setSectionVisibility } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { buildSky, findCrossing, getDegreesPerYear, getLayout, getRadius, MIDYEAR } from './sky-data';

function demoSky() {
  const sky = buildSky(createDemoContent());
  if (!sky) throw new Error('The example has years in it');
  return sky;
}

describe('buildSky', () => {
  it('draws one trail per dated project and role, the newest outermost', () => {
    const { trails, first, last } = demoSky();
    expect([first, last]).toEqual([2020, 2025]);
    expect(trails).toHaveLength(5);
    expect(trails.map(({ end }) => end)).toEqual([...trails.map(({ end }) => end)].sort((a, b) => a - b));
  });

  it('leaves hidden sections out, and has no sky without years', () => {
    const hidden = setSectionVisibility(createDemoContent(), 'experience', false);
    expect(buildSky(hidden)?.trails.every(({ targetId }) => targetId.startsWith('work-'))).toBe(true);
    expect(buildSky({ ...hidden, projects: [] })).toBeNull();
  });

  it('shortens a long label at a word', () => {
    const content = createDemoContent();
    const [project] = content.projects;
    if (!project) throw new Error('The example has projects');
    project.title.text = 'A project with a title that goes on for longer than anyone would write it';
    const label = buildSky(content)?.trails.find(({ targetId }) => targetId.includes(project.id))?.label;
    expect(label).toBe('A project with a title that goes…');
  });
});

describe('findCrossing', () => {
  it('names what was going on in a year', () => {
    const labels = findCrossing(demoSky(), 2023 + MIDYEAR).map(({ label }) => label);
    expect(labels.sort()).toEqual(['Bluepeak', 'Making search usable by keyboard', 'Northwind']);
  });
});

describe('the layout', () => {
  it('never lets a whole career overlap itself on a ring', () => {
    for (const last of [2021, 2025, 2040, 2060]) {
      expect(getDegreesPerYear({ first: 2020, last, trails: [] }) * (last - 2020 + 1)).toBeLessThan(360);
    }
  });

  it('keeps every ring inside the opening screen', () => {
    for (const [width, height] of [
      [320, 568],
      [390, 800],
      [1024, 700],
      [1440, 900],
      [2560, 1300],
    ] as const) {
      const layout = getLayout(width, height, 0);
      expect(layout.poleY - getRadius(layout, 9, 10)).toBeGreaterThan(40);
      expect(layout.poleX + layout.outer).toBeLessThan(width);
    }
  });
});
