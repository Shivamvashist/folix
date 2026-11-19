import { describe, expect, it } from 'vitest';

import { CONTENT_VERSION } from './content';
import { addItem, setText } from './edit';
import { parsePortfolioContent } from './migrate';
import { createDemoContent } from './starter';

/** A document saved in the version 1 shape, as stored before projects had pointers. */
function storedV1Content() {
  const current = createDemoContent();
  return {
    ...current,
    version: 1,
    projects: [
      {
        id: 'project-1',
        title: { text: 'Checkout rebuild', source: 'user', locked: true },
        role: '',
        year: '2025',
        problem: { text: 'Checkout was slow.', source: 'user', locked: true },
        approach: { text: '', source: 'ai', locked: false },
        outcome: { text: 'Down to 1.1s.', source: 'ai', locked: false },
        stack: ['React'],
        url: '',
      },
    ],
    experience: [{ id: 'experience-1', company: 'Acme', role: 'Engineer', period: '2022', highlights: [] }],
  };
}

describe('parsePortfolioContent', () => {
  it('accepts current content as it is', () => {
    const result = parsePortfolioContent(createDemoContent());
    expect(result).toMatchObject({ ok: true, wasMigrated: false });
  });

  it('upgrades version 1, keeping every word as a subsection', () => {
    const result = parsePortfolioContent(storedV1Content());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.wasMigrated).toBe(true);
    expect(result.content.version).toBe(CONTENT_VERSION);

    const project = result.content.projects[0];
    expect(project?.subsections).toEqual([
      {
        id: 'project-1-problem',
        heading: 'Problem',
        body: { text: 'Checkout was slow.', source: 'user', locked: true },
      },
      {
        id: 'project-1-outcome',
        heading: 'Outcome',
        body: { text: 'Down to 1.1s.', source: 'ai', locked: false },
      },
    ]);
    expect(project?.highlights).toEqual([]);
    expect(project?.stackLabel).toBe('Stack');
    expect(result.content.experience[0]).toMatchObject({ stackLabel: 'Stack', stack: [] });
  });

  it('keeps locks through the upgrade', () => {
    const result = parsePortfolioContent(storedV1Content());
    expect(result.ok && result.content.projects[0]?.subsections[0]?.body.locked).toBe(true);
  });

  it('produces content the editor can keep editing', () => {
    const result = parsePortfolioContent(storedV1Content());
    if (!result.ok) throw new Error('expected migration to succeed');
    const edited = addItem(
      setText(result.content, 'projects.0.subsections.0.heading', 'The problem'),
      'projects.0.highlights',
    );
    expect(edited.projects[0]?.subsections[0]?.heading).toBe('The problem');
    expect(edited.projects[0]?.highlights).toHaveLength(1);
  });

  it('rejects documents of no known shape', () => {
    expect(parsePortfolioContent({ version: 9 }).ok).toBe(false);
    expect(parsePortfolioContent(null).ok).toBe(false);
  });
});
