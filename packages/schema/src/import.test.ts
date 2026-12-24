import { describe, expect, it } from 'vitest';

import { aiText, type PortfolioContent, portfolioContentSchema, userText } from './content';
import { addItem, setSectionVisibility } from './edit';
import {
  applyImport,
  countImportable,
  createImportDraft,
  getMissingBasics,
  hasImportableContent,
  setItems,
  setPoints,
  setUrl,
} from './import';
import { createDemoContent } from './starter';

function numbers(count: number): string {
  return Array.from({ length: count }, (_, index) => `item ${index}`).join(', ');
}

function visibleSections(content: PortfolioContent) {
  return content.sections.filter((section) => section.isVisible).map((section) => section.id);
}

function emptyContent(): PortfolioContent {
  const content = createDemoContent();
  return {
    ...content,
    basics: {
      ...content.basics,
      name: ' ',
      role: '',
      headline: aiText(''),
      bio: aiText(''),
      email: '',
      links: [],
    },
    projects: [],
    experience: [],
    skills: [],
    education: [],
  };
}

describe('importing everything', () => {
  it('copies a portfolio without losing or changing a word', () => {
    const source = createDemoContent();
    expect(applyImport(createImportDraft(source))).toEqual(source);
  });

  it('keeps more than the intake answers could hold', () => {
    const source = createDemoContent();
    const [project] = source.projects;
    if (!project) throw new Error('Demo content has a project.');
    source.projects = Array.from({ length: 12 }, (_, index) => ({ ...project, id: `project-${index}` }));
    const result = applyImport(createImportDraft(source));
    expect(result.projects).toHaveLength(12);
    expect(result.projects[11]?.subsections).toEqual(project.subsections);
    expect(result.skills).toHaveLength(3);
  });

  it('keeps locks, so the owner’s wording stays theirs in the new portfolio', () => {
    const source = createDemoContent();
    source.basics.headline = userText('My own words.');
    expect(applyImport(createImportDraft(source)).basics.headline).toEqual(userText('My own words.'));
  });

  it('drops placeholders nobody filled in', () => {
    let source = createDemoContent();
    for (const list of ['projects', 'experience', 'skills', 'education', 'basics.links']) {
      source = addItem(source, list);
    }
    source = addItem(source, 'projects.0.highlights');
    expect(createImportDraft(source).content).toEqual(createDemoContent());
  });

  it('keeps a project that has points but no title yet', () => {
    const source = createDemoContent();
    const [project] = source.projects;
    if (!project) throw new Error('Demo content has a project.');
    source.projects = [{ ...project, title: aiText('') }];
    expect(applyImport(createImportDraft(source)).projects).toHaveLength(1);
  });

  it('is stable: applying it twice changes nothing', () => {
    const source = setSectionVisibility(createDemoContent(), 'skills', false);
    const once = applyImport(createImportDraft(source));
    expect(applyImport({ content: once, leftOut: [] })).toEqual(once);
  });

  it('never changes the source', () => {
    const source = createDemoContent();
    applyImport({ content: source, leftOut: ['bio', 'projects:project-checkout'] });
    expect(source).toEqual(createDemoContent());
  });
});

describe('leaving things out', () => {
  it('drops unticked items and hides a section with nothing left', () => {
    const { content } = createImportDraft(createDemoContent());
    const result = applyImport({
      content,
      leftOut: ['bio', 'projects:project-checkout', 'education:education-degree', 'links:link-github'],
    });
    expect(result.projects.map((project) => project.id)).toEqual([
      'project-design-system',
      'project-accessibility',
    ]);
    expect(result.basics.links.map((link) => link.id)).toEqual(['link-linkedin']);
    expect(result.basics.bio.text).toBe('');
    expect(visibleSections(result)).toEqual(['projects', 'experience', 'skills', 'contact']);
    expect(portfolioContentSchema.safeParse(result).success).toBe(true);
  });

  it('starts hidden sections unticked, and shows one again when it is ticked', () => {
    let source = setSectionVisibility(createDemoContent(), 'education', false);
    source = setSectionVisibility(source, 'about', false);
    const draft = createImportDraft(source);
    expect(draft.leftOut).toEqual(['bio', 'education:education-degree']);
    expect(draft.content.education).toHaveLength(1);
    expect(visibleSections(applyImport(draft))).not.toContain('education');
    expect(visibleSections(applyImport({ ...draft, leftOut: [] }))).toEqual(
      expect.arrayContaining(['about', 'education']),
    );
  });

  it('keeps a hidden contact section hidden', () => {
    const source = setSectionVisibility(createDemoContent(), 'contact', false);
    expect(visibleSections(applyImport(createImportDraft(source)))).not.toContain('contact');
  });

  it('never shows an email that is not there', () => {
    const source = createDemoContent();
    source.basics.email = '  ';
    expect(applyImport(createImportDraft(source)).contact.showEmail).toBe(false);
  });
});

describe('what there is to import', () => {
  it('counts filled items, and skills one by one', () => {
    expect(countImportable(addItem(createDemoContent(), 'projects'))).toEqual({
      projects: 3,
      experience: 2,
      skills: 10,
      education: 1,
      links: 2,
    });
  });

  it('knows an emptied portfolio has nothing to offer', () => {
    expect(hasImportableContent(createDemoContent())).toBe(true);
    expect(hasImportableContent(emptyContent())).toBe(false);
    expect(hasImportableContent(addItem(emptyContent(), 'projects'))).toBe(false);
  });

  it('lists missing basics in order', () => {
    expect(getMissingBasics(emptyContent())).toEqual(['name', 'role', 'headline']);
    expect(getMissingBasics(createDemoContent())).toEqual([]);
  });
});

describe('editing before importing', () => {
  it('keeps untouched points and their locks, and locks new wording', () => {
    const source = createDemoContent();
    const first = source.projects[0]?.highlights[0];
    const text = ['- A new first point', '', first?.text ?? '', '   '].join('\n');
    expect(setPoints(source, 'projects.0.highlights', text).projects[0]?.highlights).toEqual([
      userText('A new first point'),
      first,
    ]);
  });

  it('drops repeated items', () => {
    const content = setItems(createDemoContent(), 'skills.0.items', 'React, CSS, React', 20);
    expect(content.skills[0]?.items).toEqual(['React', 'CSS']);
  });

  it('keeps every list inside the schema limits', () => {
    let content = createDemoContent();
    content = setItems(content, 'skills.0.items', `${'x'.repeat(90)}, ${numbers(30)}`, 20);
    content = setItems(content, 'projects.0.stack', numbers(30), 12);
    content = setPoints(content, 'projects.0.highlights', `${'long '.repeat(90)}\n${'p\n'.repeat(20)}`);
    expect(content.skills[0]?.items).toHaveLength(20);
    expect(content.projects[0]?.stack).toHaveLength(12);
    expect(content.projects[0]?.highlights).toHaveLength(8);
    expect(portfolioContentSchema.safeParse(content).success).toBe(true);
  });

  it.each([
    ['github.com/me', 'https://github.com/me'],
    ['mailto:me@example.com', 'mailto:me@example.com'],
    ['javascript:alert(1)', ''],
    ['mailto:me', ''],
    ['', ''],
  ])('stores the link %s as %s', (typed, stored) => {
    const content = setUrl(createDemoContent(), 'basics.links.0.url', typed);
    expect(content.basics.links[0]?.url).toBe(stored);
  });
});
