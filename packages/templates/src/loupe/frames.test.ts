import { createDemoContent, setSectionVisibility } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { buildFrames, toGrid } from './frames';

describe('buildFrames', () => {
  it('starts with the about page and follows the order of the sections', () => {
    const targets = buildFrames(createDemoContent()).map((frame) => frame.targetId);
    expect(targets[0]).toBe('about');
    expect(targets.at(-1)).toBe('contact');
    expect(targets).toHaveLength(9);
    expect(new Set(targets).size).toBe(targets.length);
  });

  it('leaves out hidden and empty sections', () => {
    const hidden = setSectionVisibility(createDemoContent(), 'experience', false);
    const content = { ...hidden, skills: [], education: [] };
    const targets = buildFrames(content).map((frame) => frame.targetId);
    expect(targets.some((id) => id.startsWith('role-'))).toBe(false);
    expect(targets).not.toContain('skills');
    expect(targets).not.toContain('education');
  });

  it('names an untitled project instead of leaving a blank', () => {
    const content = createDemoContent();
    const [first] = content.projects;
    if (!first) throw new Error('The example has projects');
    first.title.text = '  ';
    expect(buildFrames(content)[1]?.title).toBe('Untitled project');
  });
});

describe('toGrid', () => {
  it('has room for every page a portfolio can have, and never a blank row', () => {
    for (let count = 1; count <= 28; count++) {
      const { columns, rows, aspect } = toGrid(count);
      expect(columns * rows).toBeGreaterThanOrEqual(count);
      expect(aspect).toBeGreaterThan(0);
      expect(columns * rows - count).toBeLessThan(columns);
    }
  });
});
