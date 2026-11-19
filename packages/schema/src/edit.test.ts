import { describe, expect, it } from 'vitest';

import { portfolioContentSchema } from './content';
import {
  addItem,
  canAddItem,
  moveItem,
  moveSection,
  readText,
  removeItem,
  setSectionVisibility,
  setText,
} from './edit';
import { createStarterContent } from './starter';

const starter = () => createStarterContent({ name: 'Shivam', email: 'shivam@example.com' });

describe('createStarterContent', () => {
  it('is valid content', () => {
    expect(portfolioContentSchema.safeParse(starter()).success).toBe(true);
  });

  it('falls back when the account has no name', () => {
    expect(createStarterContent({ name: '  ', email: '' }).basics.name).toBe('Your name');
  });
});

describe('setText', () => {
  it('turns edited AI text into locked user text', () => {
    const next = setText(starter(), 'basics.headline', 'I build fast things.');
    expect(next.basics.headline).toEqual({ text: 'I build fast things.', source: 'user', locked: true });
  });

  it('does not lock a field whose text did not change', () => {
    const content = starter();
    expect(setText(content, 'basics.headline', `  ${content.basics.headline.text} `)).toBe(content);
  });

  it('keeps plain strings as strings and collapses whitespace', () => {
    expect(setText(starter(), 'basics.name', '  Shivam \n V ').basics.name).toBe('Shivam V');
  });

  it('splits a comma list and drops empty entries', () => {
    const next = setText(starter(), 'projects.0.stack', 'React, , Go ,Rust,');
    expect(next.projects[0]?.stack).toEqual(['React', 'Go', 'Rust']);
  });

  it('edits nested AI text inside a list', () => {
    const next = setText(starter(), 'experience.0.highlights.1', 'Run the review.');
    expect(next.experience[0]?.highlights[1]?.locked).toBe(true);
  });

  it('never mutates its input', () => {
    const content = starter();
    const snapshot = JSON.stringify(content);
    setText(content, 'basics.bio', 'Changed');
    expect(JSON.stringify(content)).toBe(snapshot);
  });

  it('throws for a path that does not exist', () => {
    expect(() => setText(starter(), 'basics.nope', 'x')).toThrow();
    expect(() => setText(starter(), 'projects.99.title', 'x')).toThrow();
  });

  it('produces content that still passes the schema', () => {
    const next = setText(setText(starter(), 'projects.1.highlights.0', 'Shipped.'), 'skills.0.items', 'A, B');
    expect(portfolioContentSchema.safeParse(next).success).toBe(true);
  });
});

describe('readText', () => {
  it('reads strings, AI text and lists as text', () => {
    const content = starter();
    expect(readText(content, 'basics.name')).toBe('Shivam');
    expect(readText(content, 'basics.headline')).toBe(content.basics.headline.text);
    expect(readText(content, 'projects.0.stack')).toBe('React, Next.js, TypeScript');
  });
});

describe('list operations', () => {
  it('adds a valid placeholder item of the right kind', () => {
    const next = addItem(addItem(starter(), 'projects'), 'experience.0.highlights');
    expect(next.projects).toHaveLength(4);
    expect(next.experience[0]?.highlights).toHaveLength(3);
    expect(portfolioContentSchema.safeParse(next).success).toBe(true);
  });

  it('stops adding at the list limit', () => {
    let content = starter();
    for (let count = 0; count < 20; count += 1) content = addItem(content, 'education');
    expect(content.education).toHaveLength(6);
    expect(canAddItem(content, 'education')).toBe(false);
    expect(portfolioContentSchema.safeParse(content).success).toBe(true);
  });

  it('removes by index and ignores an index out of range', () => {
    const content = starter();
    expect(removeItem(content, 'projects', 0).projects).toHaveLength(2);
    expect(removeItem(content, 'projects', 5)).toBe(content);
  });

  it('moves an item and ignores a move past either end', () => {
    const content = starter();
    const moved = moveItem(content, 'projects', 0, 1);
    expect(moved.projects.map((project) => project.id)).toEqual([
      'project-design-system',
      'project-checkout',
      'project-accessibility',
    ]);
    expect(moveItem(content, 'projects', 0, -1)).toBe(content);
    expect(moveItem(content, 'projects', 2, 1)).toBe(content);
  });
});

describe('sections', () => {
  it('hides a section without removing it', () => {
    const next = setSectionVisibility(starter(), 'skills', false);
    expect(next.sections.find((section) => section.id === 'skills')?.isVisible).toBe(false);
    expect(next.sections).toHaveLength(6);
  });

  it('reorders sections and stays valid', () => {
    const next = moveSection(starter(), 'projects', -1);
    expect(next.sections[0]?.id).toBe('projects');
    expect(portfolioContentSchema.safeParse(next).success).toBe(true);
  });
});

describe('portfolioContentSchema', () => {
  it('rejects unsafe link schemes', () => {
    const content = starter();
    content.basics.links[0] = { id: 'x', label: 'Bad', url: 'javascript:alert(1)' };
    expect(portfolioContentSchema.safeParse(content).success).toBe(false);
  });

  it('rejects unknown keys', () => {
    const content = { ...starter(), userId: 'someone-else' };
    expect(portfolioContentSchema.safeParse(content).success).toBe(false);
  });

  it('rejects a duplicated section', () => {
    const content = starter();
    content.sections[1] = { id: 'about', isVisible: true };
    expect(portfolioContentSchema.safeParse(content).success).toBe(false);
  });
});
