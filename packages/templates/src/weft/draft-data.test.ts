import { createDemoContent } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { buildDraft } from './draft-data';

const ALL = { projects: true, experience: true };

describe('buildDraft', () => {
  it('marks a tool where it was used, and lists the most used first', () => {
    const draft = buildDraft(createDemoContent(), ALL);
    expect(draft?.columns).toHaveLength(5);
    expect(draft?.rows[0]).toEqual({ tool: 'React', marks: [true, true, false, true, false] });
  });

  it('treats the same tool in different spelling as one', () => {
    const content = createDemoContent();
    const [first, second] = content.projects;
    if (!first || !second) throw new Error('The example has projects');
    first.stack = ['React', ' figma '];
    second.stack = ['react', 'Figma'];
    const draft = buildDraft(
      { ...content, projects: [first, second] },
      { projects: true, experience: false },
    );
    expect(draft?.rows.map(({ tool }) => tool)).toEqual(['React', 'figma']);
  });

  it('leaves hidden sections out', () => {
    const draft = buildDraft(createDemoContent(), { projects: true, experience: false });
    expect(draft?.columns.every(({ kind }) => kind === 'project')).toBe(true);
  });

  it('shows nothing when there is nothing to compare', () => {
    const content = createDemoContent();
    expect(buildDraft({ ...content, projects: [], experience: [] }, ALL)).toBeNull();
    expect(
      buildDraft({ ...content, projects: content.projects.slice(0, 1), experience: [] }, ALL),
    ).toBeNull();
  });
});
