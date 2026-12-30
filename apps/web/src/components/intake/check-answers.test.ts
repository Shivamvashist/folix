import { createEmptyAnswers, createEmptyProject } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { findLinkProblem } from './check-answers';

describe('findLinkProblem', () => {
  const answers = createEmptyAnswers();

  it('lets full addresses and empty ones through', () => {
    const links = { ...answers.links, more: 'https://dribbble.com/shivam\n\nkaggle.com/shivam' };
    expect(findLinkProblem({ ...answers, links, projects: [createEmptyProject()] })).toBeNull();
  });

  it('names the line or the project that is wrong', () => {
    const links = { ...answers.links, more: 'https://dribbble.com/shivam\nmy blog' };
    expect(findLinkProblem({ ...answers, links })).toContain('my blog');
    const project = { ...createEmptyProject(), title: 'Folio Kit', url: 'soon' };
    expect(findLinkProblem({ ...answers, projects: [project] })).toContain('Folio Kit');
  });
});
